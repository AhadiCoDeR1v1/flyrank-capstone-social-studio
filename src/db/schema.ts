import { DatabaseSync } from "node:sqlite";
import { config } from "../config/index.js";

export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    source_url TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS variants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    post_id INTEGER NOT NULL,
    platform TEXT NOT NULL,
    text TEXT NOT NULL,
    hashtags TEXT NOT NULL DEFAULT '[]',
    status TEXT NOT NULL CHECK(status IN ('draft', 'approved', 'rejected', 'published')) DEFAULT 'draft',
    validation_errors TEXT DEFAULT '[]',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(post_id) REFERENCES posts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS scheduled_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    variant_id INTEGER NOT NULL,
    slot_time TEXT NOT NULL,
    status TEXT NOT NULL CHECK(status IN ('pending', 'processing', 'completed', 'failed')) DEFAULT 'pending',
    idempotency_key TEXT NOT NULL UNIQUE,
    attempt_count INTEGER NOT NULL DEFAULT 0,
    last_attempt_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(variant_id) REFERENCES variants(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS publish_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id INTEGER,
    variant_id INTEGER NOT NULL,
    platform TEXT NOT NULL,
    idempotency_key TEXT NOT NULL,
    success INTEGER NOT NULL,
    external_post_id TEXT,
    live_url TEXT,
    error TEXT,
    attempted_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY(job_id) REFERENCES scheduled_jobs(id),
    FOREIGN KEY(variant_id) REFERENCES variants(id)
);

CREATE INDEX IF NOT EXISTS idx_variants_post_id ON variants(post_id);
CREATE INDEX IF NOT EXISTS idx_variants_status ON variants(status);
CREATE INDEX IF NOT EXISTS idx_jobs_slot_status ON scheduled_jobs(slot_time, status);
CREATE INDEX IF NOT EXISTS idx_history_idempotency ON publish_history(idempotency_key);
`;

export function initDatabase(dbPath: string = config.databasePath): DatabaseSync {
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(SCHEMA_SQL);
  return db;
}
