import QRCode from "qrcode";
import { config } from "../config/config.js";
import { findMarkerByCode } from "../database/marker.database.js";
import { renderCreate } from "./marker.controller.js";

export async function showQr(req, res, next) {
  const marker = findMarkerByCode(req.params.code);
  if (!marker) return next();

  const base = config.baseUrl || `${req.protocol}://${req.get("host")}`;
  const url = `${base}/q/${marker.code}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 4 });

  renderCreate(res, { qr: { ...marker, url, svg } });
}