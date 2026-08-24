import { IngestionService } from "../services/ingestion.service.js";
import { ReviewService } from "../services/review.service.js";
import { SchedulerService } from "../services/scheduler.service.js";
import { getDatabase } from "./index.js";

async function seed() {
  console.log("🌱 Seeding Social Media Studio database...");

  const db = getDatabase();

  // Clear existing records for a fresh seed
  db.exec("DELETE FROM publish_history;");
  db.exec("DELETE FROM scheduled_jobs;");
  db.exec("DELETE FROM variants;");
  db.exec("DELETE FROM posts;");

  // 1. Ingest Sample Blog Post
  const samplePost = IngestionService.ingestPost(
    "How We Built a Crash-Resilient Social Media Scheduler",
    `Publishing social media campaigns across multiple platforms requires high reliability.
When a worker crashes mid-batch, retrying without duplicate posts is essential.
In this post, we explain how adapter architecture and SHA-256 idempotency keys solve duplicate publishing forever.`,
    "https://flyrank.io/blog/idempotent-scheduler"
  );

  console.log(`✅ Ingested Post #${samplePost.id}: "${samplePost.title}"`);

  // 2. Generate Platform Variants
  const variants = IngestionService.generateVariantsForPost(samplePost.id, ["telegram", "mock_x", "mock_linkedin"]);
  console.log(`✅ Generated ${variants.length} platform variants.`);

  // 3. Approve Telegram and Mock X variants
  const tgVariant = variants.find(v => v.platform === "telegram")!;
  const xVariant = variants.find(v => v.platform === "mock_x")!;

  ReviewService.updateVariantStatus(tgVariant.id, "approved");
  ReviewService.updateVariantStatus(xVariant.id, "approved");
  console.log(`✅ Approved variants #${tgVariant.id} (Telegram) and #${xVariant.id} (Mock X).`);

  // 4. Schedule Telegram variant for immediate execution
  const dueTime = new Date(Date.now() - 10000).toISOString(); // 10s in the past so it's immediately due
  const job = SchedulerService.scheduleVariant(tgVariant.id, dueTime);
  console.log(`✅ Scheduled Job #${job.id} for variant #${tgVariant.id} with Idempotency Key ${job.idempotencyKey.slice(0, 10)}...`);

  // 5. Execute Job
  const attempt = await SchedulerService.executeJob(job.id);
  console.log(`✅ Published Job #${job.id} via [${attempt.platform}]: Success=${attempt.success}, Live URL=${attempt.liveUrl}`);

  console.log("\n🎉 Seeding complete! Database is primed and ready.\n");
}

seed().catch(err => {
  console.error("❌ Seeding error:", err);
  process.exit(1);
});
