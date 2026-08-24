import { SchedulerService } from "../services/scheduler.service.js";
import { getDatabase, closeDatabase } from "../db/index.js";

const POLL_INTERVAL_MS = 3000;
let isRunning = true;

async function runWorkerLoop() {
  console.log(`\n==================================================`);
  console.log(`🕒 Social Media Studio Background Worker Started`);
  console.log(`⏱️  Polling Interval: ${POLL_INTERVAL_MS}ms`);
  console.log(`==================================================\n`);

  // Ensure DB initialized
  getDatabase();

  while (isRunning) {
    try {
      const attempts = await SchedulerService.processDueJobs();
      if (attempts.length > 0) {
        console.log(`[Worker] Processed ${attempts.length} job(s) at ${new Date().toISOString()}`);
        for (const attempt of attempts) {
          console.log(`  ➔ Job ${attempt.jobId} | Platform: ${attempt.platform} | Success: ${attempt.success} | IdempotencyKey: ${attempt.idempotencyKey.slice(0, 8)}...`);
        }
      }
    } catch (err: any) {
      console.error("[Worker Error]:", err.message);
    }

    await new Promise(resolve => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  console.log("[Worker] Exiting loop cleanly.");
}

function handleShutdown(signal: string) {
  console.log(`\n[Worker] Received ${signal}. Shutting down worker...`);
  isRunning = false;
  setTimeout(() => {
    closeDatabase();
    process.exit(0);
  }, 500);
}

process.on("SIGINT", () => handleShutdown("SIGINT"));
process.on("SIGTERM", () => handleShutdown("SIGTERM"));

runWorkerLoop();
