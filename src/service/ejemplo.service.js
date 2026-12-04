import { generateCode } from "../utils/code.util.js";
import { findMarkerByCode, insertMarker } from "../database/marker.database.js";

function generateUniqueCode() {
  let code;
  do {
    code = generateCode();
  } while (findMarkerByCode(code));
  return code;
}

export function saveMarker(data) {
  const code = generateUniqueCode();
  insertMarker({ ...data, code });
  return code;
}