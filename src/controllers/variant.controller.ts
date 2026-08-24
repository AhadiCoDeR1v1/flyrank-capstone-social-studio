import { Request, Response, NextFunction } from "express";
import { ReviewService } from "../services/review.service.js";
import { IngestionService } from "../services/ingestion.service.js";
import { Platform, VariantStatus } from "../types/index.js";

export class VariantController {
  public static async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const postId = req.query.postId ? parseInt(String(req.query.postId), 10) : undefined;
      const status = req.query.status as VariantStatus | undefined;

      const variants = ReviewService.getVariants({ postId, status });
      res.json({ variants });
    } catch (err) {
      next(err);
    }
  }

  public static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(String(req.params.id), 10);
      const variant = ReviewService.getVariantById(id);

      if (!variant) {
        res.status(404).json({ error: `Variant ${id} not found.` });
        return;
      }

      res.json({ variant });
    } catch (err) {
      next(err);
    }
  }

  public static async createCustom(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { postId, platform, text, hashtags } = req.body;

      if (!postId || !platform || !text) {
        res.status(400).json({ error: "Missing required fields: postId, platform, and text are required." });
        return;
      }

      const result = IngestionService.createCustomVariant(
        postId,
        platform as Platform,
        text,
        hashtags || []
      );

      if (!result.validation.isValid) {
        // PROBE 2: "Create a variant that breaks a platform rule. The validation blocks it with a clear error, before review."
        res.status(422).json({
          error: "Variant violates platform constraint profile.",
          details: result.validation.errors,
          metrics: result.validation.metrics
        });
        return;
      }

      res.status(201).json({
        message: "Variant created and passed constraint validation",
        variant: result.variant
      });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  public static async review(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(String(req.params.id), 10);
      const { status } = req.body;

      if (status !== "approved" && status !== "rejected") {
        res.status(400).json({ error: "Status must be either 'approved' or 'rejected'." });
        return;
      }

      const updated = ReviewService.updateVariantStatus(id, status);
      res.json({ message: `Variant ${id} marked as ${status}`, variant: updated });
    } catch (err: any) {
      res.status(400).json({ error: err.message });
    }
  }

  public static async edit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(String(req.params.id), 10);
      const { text, hashtags } = req.body;

      if (!text || typeof text !== "string") {
        res.status(400).json({ error: "Field 'text' is required." });
        return;
      }

      const updated = ReviewService.editVariant(id, text, hashtags);
      res.json({ message: `Variant ${id} edited successfully`, variant: updated });
    } catch (err: any) {
      res.status(422).json({ error: err.message });
    }
  }
}
