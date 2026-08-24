import { Request, Response, NextFunction } from "express";
import { SchedulerService } from "../services/scheduler.service.js";

export class ScheduleController {
  public static async schedule(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { variantId, slotTime } = req.body;

      if (!variantId || !slotTime) {
        res.status(400).json({ error: "Fields 'variantId' and 'slotTime' (ISO string) are required." });
        return;
      }

      // Enforce ISO date validity
      const parsedDate = new Date(slotTime);
      if (isNaN(parsedDate.getTime())) {
        res.status(400).json({ error: "Invalid 'slotTime' format. Provide a valid ISO timestamp (e.g. 2026-08-25T14:00:00Z)." });
        return;
      }

      // CAPSTONE PROBE 3: Returns clean 4xx if unapproved!
      const job = SchedulerService.scheduleVariant(Number(variantId), slotTime);
      res.status(201).json({
        message: "Variant scheduled successfully",
        job
      });
    } catch (err: any) {
      // Return clean 4xx error on business rule violation
      res.status(400).json({ error: err.message });
    }
  }

  public static async getJobs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const jobs = SchedulerService.getJobs();
      res.json({ jobs });
    } catch (err) {
      next(err);
    }
  }

  public static async executeNow(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const jobId = parseInt(String(req.params.id), 10);
      const attempt = await SchedulerService.executeJob(jobId);
      res.json({ message: "Job execution finished", attempt });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  }

  public static async processDue(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const attempts = await SchedulerService.processDueJobs();
      res.json({ message: `Processed ${attempts.length} due job(s)`, attempts });
    } catch (err) {
      next(err);
    }
  }

  public static async getHistory(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const variantId = req.query.variantId ? parseInt(String(req.query.variantId), 10) : undefined;
      const history = SchedulerService.getHistory({ variantId });
      res.json({ history });
    } catch (err) {
      next(err);
    }
  }
}
