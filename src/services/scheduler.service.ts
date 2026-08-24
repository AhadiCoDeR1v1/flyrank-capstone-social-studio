import crypto from "node:crypto";
import { getDatabase } from "../db/index.js";
import { ScheduledJob, PublishAttempt, Platform, Variant } from "../types/index.js";
import { ReviewService } from "./review.service.js";
import { PublisherFactory } from "../adapters/PublisherFactory.js";
import { SocialPublisher } from "../adapters/SocialPublisher.js";

export class SchedulerService {
  /**
   * Generates a deterministic idempotency key for a variant, slot time, and platform.
   */
  public static generateIdempotencyKey(variantId: number, slotTime: string, platform: Platform): string {
    const raw = `${variantId}:${slotTime}:${platform}`;
    return crypto.createHash("sha256").update(raw).digest("hex");
  }

  /**
   * Schedules an approved variant for a given time slot.
   * Enforces that unapproved variants are rejected.
   */
  public static scheduleVariant(variantId: number, slotTime: string): ScheduledJob {
    const db = getDatabase();
    const variant = ReviewService.getVariantById(variantId);

    if (!variant) {
      throw new Error(`Variant with ID ${variantId} not found.`);
    }

    // CAPSTONE RULE: Only approved variants can be scheduled! (Probe 3)
    if (variant.status !== "approved") {
      throw new Error(`Cannot schedule variant ${variantId} with status '${variant.status}'. Only 'approved' variants can be scheduled.`);
    }

    const idempotencyKey = this.generateIdempotencyKey(variantId, slotTime, variant.platform);

    // Check if identical job already exists
    const existingJob = db.prepare("SELECT * FROM scheduled_jobs WHERE idempotency_key = ?").get(idempotencyKey) as any;
    if (existingJob) {
      return this.mapJobRow(existingJob);
    }

    const stmt = db.prepare(`
      INSERT INTO scheduled_jobs (variant_id, slot_time, status, idempotency_key, attempt_count)
      VALUES (?, ?, 'pending', ?, 0)
    `);

    const info = stmt.run(variantId, slotTime, idempotencyKey);
    const row = db.prepare("SELECT * FROM scheduled_jobs WHERE id = ?").get(info.lastInsertRowid) as any;

    return this.mapJobRow(row);
  }

  /**
   * Executes a scheduled job with strict idempotency protection.
   * If the job was already published successfully (e.g. on worker retry), it will NOT publish again. (Probe 5)
   */
  public static async executeJob(jobId: number, customPublisher?: SocialPublisher): Promise<PublishAttempt> {
    const db = getDatabase();
    const jobRow = db.prepare("SELECT * FROM scheduled_jobs WHERE id = ?").get(jobId) as any;

    if (!jobRow) {
      throw new Error(`Job ${jobId} not found.`);
    }

    const job = this.mapJobRow(jobRow);
    const variant = ReviewService.getVariantById(job.variantId);

    if (!variant) {
      throw new Error(`Variant ${job.variantId} associated with Job ${jobId} not found.`);
    }

    // 1. IDEMPOTENCY CHECK: Has this exact idempotency key already succeeded?
    const existingSuccess = db.prepare(`
      SELECT * FROM publish_history 
      WHERE idempotency_key = ? AND success = 1
    `).get(job.idempotencyKey) as any;

    if (existingSuccess) {
      console.log(`[Idempotency Guard] Key ${job.idempotencyKey.slice(0, 10)}... already published. Skipping duplicate execution.`);
      return this.mapHistoryRow(existingSuccess);
    }

    // 2. Mark job as processing
    db.prepare(`
      UPDATE scheduled_jobs
      SET status = 'processing', attempt_count = attempt_count + 1, last_attempt_at = datetime('now')
      WHERE id = ?
    `).run(jobId);

    // 3. Obtain the publisher adapter
    const publisher = customPublisher || PublisherFactory.getPublisher(variant.platform);

    try {
      // 4. Perform publication via adapter
      const result = await publisher.publish(variant, job.idempotencyKey);

      // 5. Record attempt in publish_history
      const historyStmt = db.prepare(`
        INSERT INTO publish_history (job_id, variant_id, platform, idempotency_key, success, external_post_id, live_url, error)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);

      const historyInfo = historyStmt.run(
        jobId,
        variant.id,
        variant.platform,
        job.idempotencyKey,
        result.success ? 1 : 0,
        result.externalPostId || null,
        result.liveUrl || null,
        result.error || null
      );

      // 6. Update job status
      db.prepare(`
        UPDATE scheduled_jobs
        SET status = ?
        WHERE id = ?
      `).run(result.success ? "completed" : "failed", jobId);

      if (result.success) {
        // Update variant status to published
        db.prepare("UPDATE variants SET status = 'published', updated_at = datetime('now') WHERE id = ?").run(variant.id);
      }

      const recordedHistory = db.prepare("SELECT * FROM publish_history WHERE id = ?").get(historyInfo.lastInsertRowid) as any;
      return this.mapHistoryRow(recordedHistory);

    } catch (err: any) {
      // Record failure attempt
      const historyStmt = db.prepare(`
        INSERT INTO publish_history (job_id, variant_id, platform, idempotency_key, success, error)
        VALUES (?, ?, ?, ?, 0, ?)
      `);

      const historyInfo = historyStmt.run(
        jobId,
        variant.id,
        variant.platform,
        job.idempotencyKey,
        err.message || "Unknown error during publish"
      );

      db.prepare("UPDATE scheduled_jobs SET status = 'failed' WHERE id = ?").run(jobId);
      const recordedHistory = db.prepare("SELECT * FROM publish_history WHERE id = ?").get(historyInfo.lastInsertRowid) as any;
      return this.mapHistoryRow(recordedHistory);
    }
  }

  /**
   * Processes all due pending jobs where slot_time <= now.
   */
  public static async processDueJobs(): Promise<PublishAttempt[]> {
    const db = getDatabase();
    const dueJobs = db.prepare(`
      SELECT * FROM scheduled_jobs
      WHERE status IN ('pending', 'failed') AND slot_time <= datetime('now')
      ORDER BY slot_time ASC
    `).all() as any[];

    const attempts: PublishAttempt[] = [];
    for (const row of dueJobs) {
      const attempt = await this.executeJob(row.id);
      attempts.push(attempt);
    }

    return attempts;
  }

  /**
   * Gets publish history records.
   */
  public static getHistory(filter?: { variantId?: number; platform?: Platform }): PublishAttempt[] {
    const db = getDatabase();
    let query = "SELECT * FROM publish_history WHERE 1=1";
    const params: any[] = [];

    if (filter?.variantId) {
      query += " AND variant_id = ?";
      params.push(filter.variantId);
    }

    if (filter?.platform) {
      query += " AND platform = ?";
      params.push(filter.platform);
    }

    query += " ORDER BY attempted_at DESC";
    const rows = db.prepare(query).all(...params) as any[];

    return rows.map(r => this.mapHistoryRow(r));
  }

  public static getJobs(): ScheduledJob[] {
    const db = getDatabase();
    const rows = db.prepare("SELECT * FROM scheduled_jobs ORDER BY slot_time ASC").all() as any[];
    return rows.map(r => this.mapJobRow(r));
  }

  private static mapJobRow(r: any): ScheduledJob {
    return {
      id: r.id,
      variantId: r.variant_id,
      slotTime: r.slot_time,
      status: r.status,
      idempotencyKey: r.idempotency_key,
      attemptCount: r.attempt_count,
      lastAttemptAt: r.last_attempt_at,
      createdAt: r.created_at
    };
  }

  private static mapHistoryRow(r: any): PublishAttempt {
    return {
      id: r.id,
      jobId: r.job_id,
      variantId: r.variant_id,
      platform: r.platform as Platform,
      idempotencyKey: r.idempotency_key,
      success: Boolean(r.success),
      externalPostId: r.external_post_id,
      liveUrl: r.live_url,
      error: r.error,
      attemptedAt: r.attempted_at
    };
  }
}
