import { getDatabase } from "../db/index.js";
import { Post, Variant, Platform } from "../types/index.js";
import { ValidationService } from "./validation.service.js";

export class IngestionService {
  /**
   * Ingests a new post (from text or URL) and saves it as the single source of truth.
   */
  public static ingestPost(title: string, content: string, sourceUrl?: string): Post {
    const db = getDatabase();
    const stmt = db.prepare(`
      INSERT INTO posts (title, content, source_url)
      VALUES (?, ?, ?)
    `);
    const info = stmt.run(title.trim(), content.trim(), sourceUrl || null);

    const postRow = db.prepare("SELECT * FROM posts WHERE id = ?").get(info.lastInsertRowid) as any;

    return {
      id: postRow.id,
      title: postRow.title,
      content: postRow.content,
      sourceUrl: postRow.source_url,
      createdAt: postRow.created_at
    };
  }

  /**
   * Generates variants for target platforms from the stored post and validates each against its constraint profile.
   */
  public static generateVariantsForPost(postId: number, targetPlatforms: Platform[] = ["telegram", "mock_x", "mock_linkedin"]): Variant[] {
    const db = getDatabase();
    const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId) as any;

    if (!post) {
      throw new Error(`Post with ID ${postId} not found.`);
    }

    const createdVariants: Variant[] = [];

    for (const platform of targetPlatforms) {
      const generated = this.generateVariantText(post.title, post.content, platform);
      const validation = ValidationService.validateVariant(platform, generated.text, generated.hashtags);

      // Rule: "A variant that breaks a rule never reaches review" -> marked rejected or blocked
      const status = validation.isValid ? "draft" : "rejected";

      const insertStmt = db.prepare(`
        INSERT INTO variants (post_id, platform, text, hashtags, status, validation_errors)
        VALUES (?, ?, ?, ?, ?, ?)
      `);

      const info = insertStmt.run(
        postId,
        platform,
        generated.text,
        JSON.stringify(generated.hashtags),
        status,
        JSON.stringify(validation.errors)
      );

      const variantRow = db.prepare("SELECT * FROM variants WHERE id = ?").get(info.lastInsertRowid) as any;

      createdVariants.push({
        id: variantRow.id,
        postId: variantRow.post_id,
        platform: variantRow.platform as Platform,
        text: variantRow.text,
        hashtags: JSON.parse(variantRow.hashtags),
        status: variantRow.status,
        validationErrors: JSON.parse(variantRow.validation_errors || "[]"),
        createdAt: variantRow.created_at,
        updatedAt: variantRow.updated_at
      });
    }

    return createdVariants;
  }

  /**
   * Manually creates a variant for a post with constraint profile validation.
   */
  public static createCustomVariant(postId: number, platform: Platform, text: string, hashtags: string[] = []): { variant?: Variant; validation: ReturnType<typeof ValidationService.validateVariant> } {
    // 1. Enforce constraint profile validation first
    const validation = ValidationService.validateVariant(platform, text, hashtags);

    if (!validation.isValid) {
      return { validation };
    }

    // 2. Check post existence in database
    const db = getDatabase();
    const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId) as any;

    if (!post) {
      throw new Error(`Post with ID ${postId} not found.`);
    }

    const insertStmt = db.prepare(`
      INSERT INTO variants (post_id, platform, text, hashtags, status, validation_errors)
      VALUES (?, ?, ?, ?, 'draft', '[]')
    `);

    const info = insertStmt.run(postId, platform, text, JSON.stringify(hashtags));
    const variantRow = db.prepare("SELECT * FROM variants WHERE id = ?").get(info.lastInsertRowid) as any;

    return {
      variant: {
        id: variantRow.id,
        postId: variantRow.post_id,
        platform: variantRow.platform as Platform,
        text: variantRow.text,
        hashtags: JSON.parse(variantRow.hashtags),
        status: variantRow.status,
        validationErrors: [],
        createdAt: variantRow.created_at,
        updatedAt: variantRow.updated_at
      },
      validation
    };
  }

  /**
   * Helper to format content based on platform style constraints.
   */
  private static generateVariantText(title: string, content: string, platform: Platform): { text: string; hashtags: string[] } {
    const snippet = content.slice(0, 160).replace(/(\r\n|\n|\r)/gm, " ");

    switch (platform) {
      case "mock_x":
      case "x": {
        const text = `🚀 ${title}\n\n${snippet.slice(0, 120)}...\n\nRead more below:`;
        return { text, hashtags: ["#tech", "#dev"] };
      }
      case "mock_linkedin":
      case "linkedin": {
        const text = `📌 Deep Dive: ${title}\n\n${content.slice(0, 500)}\n\nWhat are your thoughts on this architecture? Share below!`;
        return { text, hashtags: ["#SoftwareEngineering", "#Backend"] };
      }
      case "telegram":
      default: {
        const text = `📢 **${title}**\n\n${content}\n\n🔗 Source: Social Media Studio`;
        return { text, hashtags: ["#announcement"] };
      }
    }
  }
}
