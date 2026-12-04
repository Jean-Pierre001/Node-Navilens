import { speak, stopSpeech } from "./speech.js";

// Orden de lectura: primero dónde estás y el peligro
const FIELDS = ["title", "warning", "description", "instructions"];
let text = "";

function setStatus(message) {
  document.querySelector("#status").textContent = message;
}

export function hideResult() {
  stopSpeech();
  document.querySelector("#result").hidden = true;
  setStatus("");
}

export function showError(message) {
  document.querySelector("#result").hidden = true;
  setStatus(message);
  speak(message);
}

export async function showMarker(code) {
  hideResult();
  setStatus("Cargando...");
  try {
    const response = await fetch(`/api/markers/${encodeURIComponent(code)}`);
    if (!response.ok) return showError("Código no encontrado.");

    const marker = await response.json();
    for (const field of FIELDS) {
      document.querySelector(`#${field}`).textContent = marker[field] || "";
    }
    document.querySelector("#result").hidden = false;
    setStatus("");

    text = FIELDS.map((field) => marker[field]).filter(Boolean).join(". ");
    speak(text);
  } catch {
    showError("No se pudo cargar la información. Revisá la conexión.");
  }
}

document.querySelector("#speak")?.addEventListener("click", () => speak(text));
document.querySelector("#stop")?.addEventListener("click", stopSpeech);