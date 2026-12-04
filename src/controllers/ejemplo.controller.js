import { findMarkerByCode } from "../database/ejemplo.database.js";

export function getMarker(req, res) {
  const marker = findMarkerByCode(req.params.code);
  if (!marker) {
    return res.status(404).json({ error: "Código no encontrado" });
  }

  res.json(marker);
}