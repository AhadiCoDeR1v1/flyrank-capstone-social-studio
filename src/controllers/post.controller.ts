import { Request, Response, NextFunction } from "express";
import { IngestionService } from "../services/ingestion.service.js";
import { getDatabase } from "../db/index.js";
import { Platform } from "../types/index.js";

export class PostController {
  public static async ingest(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { title, content, sourceUrl, platforms } = req.body;

      if (!title || typeof title !== "string" || !content || typeof content !== "string") {
        res.status(400).json({ error: "Missing or invalid required fields: 'title' and 'content' must be non-empty strings." });
        return;
      }

      // Ingest the post as the single source of truth
      const post = IngestionService.ingestPost(title, content, sourceUrl);

      // Generate variants for target platforms
      const targetPlatforms: Platform[] = Array.isArray(platforms) && platforms.length > 0
        ? platforms
        : ["telegram", "mock_x", "mock_linkedin"];

      const variants = IngestionService.generateVariantsForPost(post.id, targetPlatforms);

      res.status(201).json({
        message: "Post ingested and variants generated successfully",
        post,
        variants
      });
    } catch (err) {
      next(err);
    }
  }

  public static async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const db = getDatabase();
      const posts = db.prepare("SELECT * FROM posts ORDER BY created_at DESC").all();
      res.json({ posts });
    } catch (err) {
      next(err);
    }
  }

  public static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = parseInt(String(req.params.id), 10);
      const db = getDatabase();
      const post = db.prepare("SELECT * FROM posts WHERE id = ?").get(postId);

      if (!post) {
        res.status(404).json({ error: `Post ${postId} not found.` });
        return;
      }

      const variants = db.prepare("SELECT * FROM variants WHERE post_id = ?").all(postId);

      res.json({ post, variants });
    } catch (err) {
      next(err);
    }
  }
}
