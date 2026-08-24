import { createApp } from "./app.js";
import { config } from "./config/index.js";
import { getDatabase } from "./db/index.js";

const app = createApp();

// Initialize Database connection on boot
getDatabase();

app.listen(config.port, () => {
  console.log(`\n==================================================`);
  console.log(`🚀 Social Media Studio API Server Running`);
  console.log(`📡 URL: http://localhost:${config.port}`);
  console.log(`⚙️  Active Publisher: ${config.activePublisher}`);
  console.log(`📦 Database: ${config.databasePath}`);
  console.log(`==================================================\n`);
});
