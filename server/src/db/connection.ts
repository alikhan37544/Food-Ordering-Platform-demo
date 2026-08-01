import Database from "better-sqlite3";
import { config } from "../config.js";
import { runSchema } from "./schema.js";
import { logger } from "../utils/logger.js";

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance === null) {
    dbInstance = new Database(config.dbPath);
    dbInstance.pragma("journal_mode = WAL");
    dbInstance.pragma("foreign_keys = ON");
    dbInstance.pragma("busy_timeout = 5000");
    logger.info("Database connection established", { path: config.dbPath });
  }
  return dbInstance;
}

export function initDb(): void {
  const db = getDb();
  runSchema(db);
  logger.info("Database schema initialized");
}

export function closeDb(): void {
  if (dbInstance !== null) {
    dbInstance.close();
    dbInstance = null;
    logger.info("Database connection closed");
  }
}
