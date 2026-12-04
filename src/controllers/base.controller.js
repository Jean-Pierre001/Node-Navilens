import QRCode from "qrcode";
import { config } from "../config/config.js";
import { listMarkers, findMarker, saveMarker } from "../service/base.service.js";
import { readForm, isComplete } from "../util/base.util.js";

function renderCreate(res, data = {}) {
  res.render("index", {
    markers: listMarkers(),
    form: {},
    error: null,
    qr: null,
    ...data,
  });
}

export function showCreate(req, res) {
  renderCreate(res);
}

export function createMarker(req, res) {
  const form = readForm(req.body);

  if (!isComplete(form)) {
    res.status(400);
    return renderCreate(res, { form, error: "Completá todos los campos obligatorios." });
  }

  res.redirect(`/qr/${saveMarker(form)}`);
}

export async function showQr(req, res, next) {
  const marker = findMarker(req.params.code);
  if (!marker) return next();

  const base = config.baseUrl || `${req.protocol}://${req.get("host")}`;
  const url = `${base}/q/${marker.code}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 4 });

  renderCreate(res, { qr: { ...marker, url, svg } });
}

export function showReader(req, res) {
  res.render("reader", { code: req.params.code || "" });
}

export function getMarker(req, res) {
  const marker = findMarker(req.params.code);
  if (!marker) return res.status(404).json({ error: "Código no encontrado" });
  res.json(marker);
}