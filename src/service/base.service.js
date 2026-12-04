import Database from "better-sqlite3";
import { config } from "../config/config.js";
import { generateCode } from "../util/base.util.js";

const db = new Database(config.dbFile);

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

export function listMarkers() {
  return db.prepare("SELECT code, name FROM markers ORDER BY rowid DESC").all();
}

export function findMarker(code) {
  return db.prepare("SELECT * FROM markers WHERE code = ?").get(code);
}

export function saveMarker(data) {
  let code;
  do {
    code = generateCode();
  } while (findMarker(code));

  db.prepare(`
    INSERT INTO markers (code, name, title, warning, description, instructions)
    VALUES (@code, @name, @title, @warning, @description, @instructions)
  `).run({ ...data, code });

  return code;
}