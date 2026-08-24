import { getDatabase } from "../db/index.js";
import { Variant, VariantStatus, Platform } from "../types/index.js";
import { ValidationService } from "./validation.service.js";

export class ReviewService {
  /**
   * Retrieves all variants, optionally filtered by status or postId.
   */
  public static getVariants(filter?: { postId?: number; status?: VariantStatus }): Variant[] {
    const db = getDatabase();
    let query = "SELECT * FROM variants WHERE 1=1";
    const params: any[] = [];

    if (filter?.postId) {
      query += " AND post_id = ?";
      params.push(filter.postId);
    }

    if (filter?.status) {
      query += " AND status = ?";
      params.push(filter.status);
    }

    query += " ORDER BY id DESC";

    const rows = db.prepare(query).all(...params) as any[];

    return rows.map(r => ({
      id: r.id,
      postId: r.post_id,
      platform: r.platform as Platform,
      text: r.text,
      hashtags: JSON.parse(r.hashtags || "[]"),
      status: r.status as VariantStatus,
      validationErrors: JSON.parse(r.validation_errors || "[]"),
      createdAt: r.created_at,
      updatedAt: r.updated_at
    }));
  }

  /**
   * Retrieves a single variant by ID.
   */
  public static getVariantById(id: number): Variant | null {
    const db = getDatabase();
    const row = db.prepare("SELECT * FROM variants WHERE id = ?").get(id) as any;
    if (!row) return null;

    return {
      id: row.id,
      postId: row.post_id,
      platform: row.platform as Platform,
      text: row.text,
      hashtags: JSON.parse(row.hashtags || "[]"),
      status: row.status as VariantStatus,
      validationErrors: JSON.parse(row.validation_errors || "[]"),
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  /**
   * Approves or rejects a variant.
   */
  public static updateVariantStatus(variantId: number, status: "approved" | "rejected"): Variant {
    const db = getDatabase();
    const variant = this.getVariantById(variantId);

    if (!variant) {
      throw new Error(`Variant with ID ${variantId} does not exist.`);
    }

    if (status === "approved") {
      // Re-check constraints before approval
      const validation = ValidationService.validateVariant(variant.platform, variant.text, variant.hashtags);
      if (!validation.isValid) {
        throw new Error(`Cannot approve variant: fails constraint profile (${validation.errors.join(", ")})`);
      }
    }

    db.prepare(`
      UPDATE variants
      SET status = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(status, variantId);

    return this.getVariantById(variantId)!;
  }

  /**
   * Edits a variant's content and re-validates against constraint profile.
   */
  public static editVariant(variantId: number, newText: string, newHashtags?: string[]): Variant {
    const db = getDatabase();
    const variant = this.getVariantById(variantId);

    if (!variant) {
      throw new Error(`Variant with ID ${variantId} does not exist.`);
    }

    const hashtagsToUse = newHashtags !== undefined ? newHashtags : variant.hashtags;
    const validation = ValidationService.validateVariant(variant.platform, newText, hashtagsToUse);

    if (!validation.isValid) {
      throw new Error(`Cannot update variant: violates constraints (${validation.errors.join("; ")})`);
    }

    db.prepare(`
      UPDATE variants
      SET text = ?, hashtags = ?, status = 'draft', validation_errors = '[]', updated_at = datetime('now')
      WHERE id = ?
    `).run(newText, JSON.stringify(hashtagsToUse), variantId);

    return this.getVariantById(variantId)!;
  }
}
