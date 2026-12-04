const db = require('../database/db');

const COLUMNS = 'm.code, c.title, c.warning, c.description, c.instructions';
const FROM = `
  FROM markers m
  JOIN contents c ON c.location_id = m.location_id AND c.lang = 'es'
`;

// Lo usa también el lector: no incluye el dueño
const findAll = () => db.prepare(`SELECT ${COLUMNS} ${FROM} ORDER BY m.code`).all();

const findByCode = (code) =>
  db.prepare(`SELECT ${COLUMNS}, m.owner ${FROM} WHERE m.code = ?`).get(code);

const findAllWithOwner = () =>
  db.prepare(`SELECT ${COLUMNS}, m.owner ${FROM} ORDER BY m.code`).all();

const findByOwner = (owner) =>
  db.prepare(`SELECT ${COLUMNS}, m.owner ${FROM} WHERE m.owner = ? ORDER BY m.code`).all(owner);

const insert = db.transaction((code, content, owner) => {
  const locationId = db.prepare('INSERT INTO locations DEFAULT VALUES').run().lastInsertRowid;
  db.prepare("INSERT INTO markers (code, location_id, type, owner) VALUES (?, ?, 'place', ?)")
    .run(code, locationId, owner);
  db.prepare(`
    INSERT INTO contents (location_id, title, warning, description, instructions)
    VALUES (@locationId, @title, @warning, @description, @instructions)
  `).run({ ...content, locationId });
});

const update = (code, content) =>
  db.prepare(`
    UPDATE contents
    SET title = @title, warning = @warning, description = @description, instructions = @instructions
    WHERE lang = 'es' AND location_id = (SELECT location_id FROM markers WHERE code = @code)
  `).run({ ...content, code });

const remove = db.transaction((code) => {
  const marker = db.prepare('SELECT location_id FROM markers WHERE code = ?').get(code);
  if (!marker) return;

  const id = marker.location_id;
  db.prepare('DELETE FROM markers WHERE code = ?').run(code);

  // El lugar se borra solo si ningún otro tag lo usa
  if (!db.prepare('SELECT 1 FROM markers WHERE location_id = ?').get(id)) {
    db.prepare('DELETE FROM contents WHERE location_id = ?').run(id);
    db.prepare('DELETE FROM locations WHERE id = ?').run(id);
  }
});

module.exports = { findAll, findByCode, findAllWithOwner, findByOwner, insert, update, remove };