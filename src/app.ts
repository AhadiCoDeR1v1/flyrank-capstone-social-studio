import express, { Express } from "express";
import { PostController } from "./controllers/post.controller.js";
import { VariantController } from "./controllers/variant.controller.js";
import { ScheduleController } from "./controllers/schedule.controller.js";
import { requestLogger } from "./middleware/requestLogger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { PLATFORM_CONSTRAINTS } from "./config/constraints.js";
import { config } from "./config/index.js";

export function createApp(): Express {
  const app = express();

  // Standard middleware
  app.use(express.json());
  app.use(requestLogger);

  // Health and Metadata
  app.get("/health", (req, res) => {
    res.json({
      status: "healthy",
      service: "Social Media Studio",
      timestamp: new Date().toISOString(),
      activePublisher: config.activePublisher
    });
  });

  // Platform constraint profiles inspection
  app.get("/api/constraints", (req, res) => {
    res.json({ constraints: PLATFORM_CONSTRAINTS });
  });

  // --- Post Ingestion Endpoints ---
  app.post("/api/posts/ingest", PostController.ingest);
  app.get("/api/posts", PostController.getAll);
  app.get("/api/posts/:id", PostController.getById);

  // --- Variant Review Endpoints ---
  app.get("/api/variants", VariantController.getAll);
  app.get("/api/variants/:id", VariantController.getById);
  app.post("/api/variants", VariantController.createCustom);
  app.patch("/api/variants/:id/review", VariantController.review);
  app.put("/api/variants/:id", VariantController.edit);

  // --- Scheduling & Publish History Endpoints ---
  app.post("/api/schedule", ScheduleController.schedule);
  app.get("/api/schedule/jobs", ScheduleController.getJobs);
  app.post("/api/schedule/jobs/:id/execute", ScheduleController.executeNow);
  app.post("/api/schedule/process-now", ScheduleController.processDue);
  app.get("/api/publish-history", ScheduleController.getHistory);

  // Error boundary
  app.use(errorHandler);

  return app;
}
