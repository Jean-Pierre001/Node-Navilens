import Database from "better-sqlite3";
import { config } from "../config/config.js";

export const db = new Database(config.dbFile);

db.exec(`
  CREATE TABLE IF NOT EXISTS markers (
    code         TEXT PRIMARY KEY,
    name         TEXT NOT NULL,
    title        TEXT NOT NULL,
    warning      TEXT,
    description  TEXT NOT NULL,
    instructions TEXT NOT NULL
  )
`);