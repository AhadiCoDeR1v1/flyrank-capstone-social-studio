import dotenv from "dotenv";
import path from "node:path";
import { Platform } from "../types/index.js";

dotenv.config();

export interface AppConfig {
  port: number;
  nodeEnv: string;
  databasePath: string;
  activePublisher: Platform;
  telegram: {
    botToken?: string;
    chatId?: string;
  };
}

export const config: AppConfig = {
  port: parseInt(process.env.PORT || "3000", 10),
  nodeEnv: process.env.NODE_ENV || "development",
  databasePath: process.env.DATABASE_PATH || path.join(process.cwd(), "social_studio.db"),
  activePublisher: (process.env.ACTIVE_PUBLISHER as Platform) || "mock_x",
  telegram: {
    botToken: process.env.TELEGRAM_BOT_TOKEN,
    chatId: process.env.TELEGRAM_CHAT_ID
  }
};
