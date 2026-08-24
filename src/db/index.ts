import { DatabaseSync } from "node:sqlite";
import { initDatabase } from "./schema.js";
import { config } from "../config/index.js";

let dbInstance: DatabaseSync | null = null;

export function getDatabase(customPath?: string): DatabaseSync {
  if (!dbInstance || customPath) {
    dbInstance = initDatabase(customPath || config.databasePath);
  }
  return dbInstance;
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
