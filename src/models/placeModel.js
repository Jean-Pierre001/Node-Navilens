const db = require('../database/db');

const SELECT = `
  SELECT m.code, c.title, c.warning, c.description, c.instructions
  FROM markers m
  JOIN contents c ON c.location_id = m.location_id AND c.lang = 'es'
`;

const findAll = () => db.prepare(`${SELECT} ORDER BY m.code`).all();

const findByCode = (code) => db.prepare(`${SELECT} WHERE m.code = ?`).get(code);

const insert = db.transaction((code, content) => {
  const locationId = db.prepare('INSERT INTO locations DEFAULT VALUES').run().lastInsertRowid;
  db.prepare("INSERT INTO markers (code, location_id, type) VALUES (?, ?, 'place')").run(code, locationId);
  db.prepare(`
    INSERT INTO contents (location_id, title, warning, description, instructions)
    VALUES (@locationId, @title, @warning, @description, @instructions)
  `).run({ ...content, locationId });
});

module.exports = { findAll, findByCode, insert };
