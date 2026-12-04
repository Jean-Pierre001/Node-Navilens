import { showMarker, showError, hideResult } from "./result.js";

const reader = document.querySelector("#reader");
const camera = document.querySelector("#camera");
const video = document.querySelector("#video");
const toggle = document.querySelector("#toggle");
const canvas = document.createElement("canvas");
let stream = null;

// Solo se aceptan direcciones de este sitio con la forma /q/CODIGO
function readCode(value) {
  try {
    const url = new URL(value);
    const match = url.pathname.match(/^\/q\/([A-Z0-9]+)$/);
    return url.origin === location.origin && match ? match[1] : null;
  } catch {
    return null;
  }
}

function stopCamera() {
  stream?.getTracks().forEach((track) => track.stop());
  stream = null;
  camera.hidden = true;
  toggle.textContent = "Activar cámara";
}

function scan() {
  if (!stream) return;

  if (video.readyState === video.HAVE_ENOUGH_DATA) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.drawImage(video, 0, 0);
    const image = context.getImageData(0, 0, canvas.width, canvas.height);
    const found = window.jsQR(image.data, image.width, image.height);

    if (found?.data) {
      stopCamera();
      navigator.vibrate?.(200); // aviso táctil donde el teléfono lo permite
      const code = readCode(found.data);
      return code ? showMarker(code) : showError("Este código no pertenece al sistema.");
    }
  }
  requestAnimationFrame(scan);
}

function cameraError(error) {
  if (error.name === "NotAllowedError") {
    return "Permiso de cámara denegado. Habilitalo desde el candado de la barra de direcciones y recargá la página.";
  }
  if (error.name === "NotFoundError") return "No se encontró ninguna cámara.";
  if (error.name === "NotReadableError") return "Otra aplicación está usando la cámara.";
  return "No se pudo usar la cámara.";
}

async function startCamera() {
  // Los navegadores solo permiten la cámara en HTTPS o en localhost
  if (!navigator.mediaDevices?.getUserMedia) {
    return showError("La cámara necesita una conexión segura: usá HTTPS o localhost.");
  }

  hideResult();
  toggle.disabled = true;
  try {
    // Esta llamada es la que muestra el pedido de permiso
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    video.srcObject = stream;
    camera.hidden = false;
    toggle.textContent = "Cancelar";
    await video.play();
    scan();
  } catch (error) {
    stopCamera();
    showError(cameraError(error));
  } finally {
    toggle.disabled = false;
  }
}

if (reader) {
  toggle.addEventListener("click", () => (stream ? stopCamera() : startCamera()));
  // Con código en la dirección se muestra el contenido; sin código se pide la cámara
  if (reader.dataset.code) showMarker(reader.dataset.code);
  else startCamera();
}