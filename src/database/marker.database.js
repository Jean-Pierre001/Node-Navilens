import { db } from "./database.js";

export function listMarkers() {
  return db.prepare("SELECT code, name FROM markers ORDER BY rowid DESC").all();
}

export function findMarkerByCode(code) {
  return db.prepare("SELECT * FROM markers WHERE code = ?").get(code);
}

export function insertMarker(marker) {
  db.prepare(`
    INSERT INTO markers (code, name, title, warning, description, instructions)
    VALUES (@code, @name, @title, @warning, @description, @instructions)
  `).run(marker);
}