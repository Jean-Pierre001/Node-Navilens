const path = require('path');
const Database = require('better-sqlite3');

const db = new Database(process.env.DB_FILE || path.join(__dirname, 'app.db'));
db.pragma('foreign_keys = ON');
db.exec(`
  CREATE TABLE IF NOT EXISTS locations (id INTEGER PRIMARY KEY);
  CREATE TABLE IF NOT EXISTS markers (
    code        INTEGER PRIMARY KEY CHECK (code BETWEEN 0 AND 586), -- ID del AprilTag
    location_id INTEGER NOT NULL REFERENCES locations(id),
    type        TEXT NOT NULL DEFAULT 'place'
  );
  CREATE TABLE IF NOT EXISTS contents (
    location_id  INTEGER NOT NULL REFERENCES locations(id),
    lang         TEXT NOT NULL DEFAULT 'es',
    title        TEXT NOT NULL,
    warning      TEXT,
    description  TEXT NOT NULL,
    instructions TEXT,
    audio_url    TEXT,
    PRIMARY KEY (location_id, lang)
  );
`);

module.exports = db;
