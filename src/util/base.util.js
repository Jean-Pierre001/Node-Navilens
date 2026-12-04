import { randomInt } from "node:crypto";

// Sin 0, O, 1, I ni L para no confundir al leer el código
const CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateCode(length = 4) {
  return Array.from({ length }, () => CHARS[randomInt(CHARS.length)]).join("");
}

export function readForm(body = {}) {
  const field = (key) => String(body[key] ?? "").trim();
  return {
    name: field("name"),
    title: field("title"),
    warning: field("warning"),
    description: field("description"),
    instructions: field("instructions"),
  };
}

export function isComplete({ name, title, description, instructions }) {
  return Boolean(name && title && description && instructions);
}