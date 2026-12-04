import { listMarkers } from "../database/marker.database.js";
import { saveMarker } from "../service/marker.service.js";
import { readForm, isComplete } from "../util/validatedMarker.util.js";

export function renderCreate(res, data = {}) {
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
    return renderCreate(res, {
      form,
      error: "Completá todos los campos obligatorios.",
    });
  }

  res.redirect(`/qr/${saveMarker(form)}`);
}