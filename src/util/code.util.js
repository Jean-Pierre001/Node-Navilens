import { randomInt } from "node:crypto";

// Sin 0, O, 1, I ni L para no confundir al leer el código
const CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateCode(length = 4) {
  return Array.from({ length }, () => CHARS[randomInt(CHARS.length)]).join("");
}