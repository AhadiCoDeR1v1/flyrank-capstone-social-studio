import { describe, it, expect, beforeEach, afterAll } from "vitest";
import request from "supertest";
import { createApp } from "../src/app.js";
import { getDatabase, closeDatabase } from "../src/db/index.js";
import { IngestionService } from "../src/services/ingestion.service.js";
import { ReviewService } from "../src/services/review.service.js";
import { SchedulerService } from "../src/services/scheduler.service.js";
import { PublisherFactory } from "../src/adapters/PublisherFactory.js";
import { MockXPublisher } from "../src/adapters/MockXPublisher.js";
import { MockLinkedInPublisher } from "../src/adapters/MockLinkedInPublisher.js";
import { TelegramPublisher } from "../src/adapters/TelegramPublisher.js";
import path from "node:path";
import fs from "node:fs";

const TEST_DB_PATH = path.join(process.cwd(), "test_probes.db");

describe("FlyRank Capstone - Acceptance Probes (1 to 6)", () => {
  let app: any;

  beforeEach(() => {
    // Reset test database for clean state
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
    closeDatabase();
    getDatabase(TEST_DB_PATH);
    app = createApp();
  });

  afterAll(() => {
    closeDatabase();
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
  });

  // -------------------------------------------------------------
  // PROBE 1: Ingest sample post and generate valid variants
  // -------------------------------------------------------------
  it("PROBE 1: Ingests a post and generates valid variants that pass constraint profiles", async () => {
    const res = await request(app)
      .post("/api/posts/ingest")
      .send({
        title: "Scaling Distributed Caches",
        content: "Understanding Redis clusters, sharding, and memory eviction strategies.",
        sourceUrl: "https://example.com/caching",
        platforms: ["telegram", "mock_x", "mock_linkedin"]
      });

    expect(res.status).toBe(201);
    expect(res.body.post).toBeDefined();
    expect(res.body.post.title).toBe("Scaling Distributed Caches");
    expect(res.body.variants.length).toBe(3);

    // Each variant must pass its constraint profile (status starts in draft)
    for (const v of res.body.variants) {
      expect(v.status).toBe("draft");
      expect(v.validationErrors).toEqual([]);
      expect(v.text.length).toBeGreaterThan(0);
    }
  });

  // -------------------------------------------------------------
  // PROBE 2: Create a rule-breaking variant; validation blocks it before review
  // -------------------------------------------------------------
  it("PROBE 2: Blocks a variant that breaks platform rules with a clear error before review", async () => {
    // Ingest valid post first
    const postRes = await request(app)
      .post("/api/posts/ingest")
      .send({
        title: "Test Post",
        content: "Short content"
      });
    const postId = postRes.body.post.id;

    // Try creating an X variant exceeding 280 characters limit (e.g. 350 chars)
    const longText = "A".repeat(350);
    const brokenRes = await request(app)
      .post("/api/variants")
      .send({
        postId,
        platform: "mock_x",
        text: longText,
        hashtags: ["#exceeding", "#limits", "#rule", "#broken", "#toomanytags"]
      });

    expect(brokenRes.status).toBe(422);
    expect(brokenRes.body.error).toContain("violates platform constraint profile");
    expect(brokenRes.body.details.length).toBeGreaterThan(0);
    expect(brokenRes.body.details[0]).toMatch(/Character count .* exceeds maximum allowed/);
  });

  // -------------------------------------------------------------
  // PROBE 3: Try to schedule an unapproved variant; returns clean 4xx
  // -------------------------------------------------------------
  it("PROBE 3: Refuses to schedule an unapproved (draft/rejected) variant with a clean 4xx", async () => {
    const postRes = await request(app)
      .post("/api/posts/ingest")
      .send({
        title: "Draft Only Article",
        content: "This article is still a draft and has not been reviewed."
      });

    const unapprovedVariant = postRes.body.variants[0];
    expect(unapprovedVariant.status).toBe("draft");

    // Attempt to schedule unapproved variant
    const scheduleRes = await request(app)
      .post("/api/schedule")
      .send({
        variantId: unapprovedVariant.id,
        slotTime: "2026-08-25T14:00:00Z"
      });

    expect(scheduleRes.status).toBe(400);
    expect(scheduleRes.body.error).toMatch(/Cannot schedule variant.*Only 'approved' variants can be scheduled/i);
  });

  // -------------------------------------------------------------
  // PROBE 4: Approve variant and schedule; publishes to target with live link
  // -------------------------------------------------------------
  it("PROBE 4: Approves a variant, schedules it, and publishes with live message link in history", async () => {
    // 1. Ingest post
    const post = IngestionService.ingestPost("Launch Day", "Our product is now live for everyone!");
    const variants = IngestionService.generateVariantsForPost(post.id, ["telegram"]);
    const variantId = variants[0].id;

    // 2. Approve variant
    const approved = ReviewService.updateVariantStatus(variantId, "approved");
    expect(approved.status).toBe("approved");

    // 3. Schedule variant
    const slotTime = new Date(Date.now() - 5000).toISOString(); // 5 seconds ago
    const job = SchedulerService.scheduleVariant(variantId, slotTime);
    expect(job.status).toBe("pending");

    // 4. Execute publication via Telegram adapter
    const attempt = await SchedulerService.executeJob(job.id);
    expect(attempt.success).toBe(true);
    expect(attempt.platform).toBe("telegram");
    expect(attempt.externalPostId).toBeDefined();
    expect(attempt.liveUrl).toMatch(/https:\/\/t\.me\/.+/);

    // 5. Verify publish history record
    const history = SchedulerService.getHistory({ variantId });
    expect(history.length).toBe(1);
    expect(history[0].liveUrl).toBe(attempt.liveUrl);
  });

  // -------------------------------------------------------------
  // PROBE 5: Crash & retry: stop worker mid-batch, restart, zero duplicate posts
  // -------------------------------------------------------------
  it("PROBE 5: Force retry after crash/interruption produces exactly one successful post (Idempotency)", async () => {
    const post = IngestionService.ingestPost("Resilience Test", "Testing duplicate protection.");
    const variants = IngestionService.generateVariantsForPost(post.id, ["mock_x"]);
    const variantId = variants[0].id;
    ReviewService.updateVariantStatus(variantId, "approved");

    const slotTime = "2026-08-25T16:00:00Z";
    const job = SchedulerService.scheduleVariant(variantId, slotTime);

    // First execution attempt (succeeds)
    const attempt1 = await SchedulerService.executeJob(job.id);
    expect(attempt1.success).toBe(true);

    // SIMULATED CRASH & RETRY: Attempt to execute the exact same job a 2nd and 3rd time
    const attempt2 = await SchedulerService.executeJob(job.id);
    const attempt3 = await SchedulerService.executeJob(job.id);

    // All return the exact same success attempt
    expect(attempt2.idempotencyKey).toBe(attempt1.idempotencyKey);
    expect(attempt3.idempotencyKey).toBe(attempt1.idempotencyKey);

    // Publish history MUST have exactly ONE successful publish for this idempotency key
    const db = getDatabase();
    const successfulAttempts = db.prepare(`
      SELECT * FROM publish_history 
      WHERE idempotency_key = ? AND success = 1
    `).all(job.idempotencyKey);

    expect(successfulAttempts.length).toBe(1);
  });

  // -------------------------------------------------------------
  // PROBE 6: Swap adapter in config (telegram -> mock_x); no business logic change
  // -------------------------------------------------------------
  it("PROBE 6: Swapping publisher adapter changes destination without altering business logic", async () => {
    const post = IngestionService.ingestPost("Adapter Pattern", "Seamlessly swapping adapters.");
    const variants = IngestionService.generateVariantsForPost(post.id, ["mock_x"]);
    const variant = variants[0];
    ReviewService.updateVariantStatus(variant.id, "approved");

    const idempotencyKey = SchedulerService.generateIdempotencyKey(variant.id, "2026-08-25T18:00:00Z", "mock_x");

    // Publish using MockXPublisher
    const xAdapter = new MockXPublisher();
    const xResult = await xAdapter.publish(variant, idempotencyKey);
    expect(xResult.success).toBe(true);
    expect(xResult.platform).toBe("mock_x");
    expect(xResult.liveUrl).toContain("x.com");

    // Swap to MockLinkedInPublisher with zero change to variant or business logic
    const linkedInAdapter = new MockLinkedInPublisher();
    const linkedInResult = await linkedInAdapter.publish(variant, idempotencyKey);
    expect(linkedInResult.success).toBe(true);
    expect(linkedInResult.platform).toBe("mock_linkedin");
    expect(linkedInResult.liveUrl).toContain("linkedin.com");
  });
});
