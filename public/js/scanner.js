import { speak } from './speech.js';

const REPEAT_AFTER_MS = 4000; // el mismo tag se repite solo si dejó de verse este tiempo
const root = document.querySelector('[data-reader]');

if (root) {
  const $ = (name) => root.querySelector(`[data-${name}]`);
  const video = $('video');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const lastSeen = new Map();
  let contents;
  let previous = new Set(); // tags del cuadro anterior
  let worker;

  const say = (text) => {
    $('text').textContent = text;
    speak(text);
  };

  const announce = (code) => {
    const now = Date.now();
    const isNew = now - (lastSeen.get(code) ?? 0) > REPEAT_AFTER_MS;
    lastSeen.set(code, now);
    if (!isNew) return;

    const place = contents.get(code);
    if (!place) return say('Este código no pertenece al sistema.');
    // Orden de lectura: lo urgente primero
    say([place.title, place.warning, place.description, place.instructions]
      .filter(Boolean)
      .map((t) => t.replace(/[.\s]+$/, ''))
      .join('. ') + '.');
  };

  const sendFrame = () => {
    if (!video.videoWidth) return requestAnimationFrame(sendFrame);
    const scale = Math.min(1, 640 / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const { data, width, height } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const gray = new Uint8Array(width * height);
    for (let i = 0; i < gray.length; i++) {
      gray[i] = (data[i * 4] + data[i * 4 + 1] + data[i * 4 + 2]) / 3;
    }
    worker.postMessage({ gray, width, height }, [gray.buffer]);
  };

  $('start').addEventListener('click', async () => {
    $('start').disabled = true;
    speak('Cámara iniciada.'); // el primer audio debe salir de un toque del usuario
    try {
      const list = await (await fetch('/api/contents')).json();
      contents = new Map(list.map((p) => [p.code, p]));
      video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      await video.play();

      worker = new Worker('/js/detector.worker.js');
      worker.onerror = () => { $('status').textContent = 'No se pudo cargar el detector.'; };
      worker.onmessage = ({ data }) => {
        // Solo cuenta si aparece en dos cuadros seguidos, para evitar lecturas falsas
        data.codes.filter((code) => previous.has(code)).forEach(announce);
        previous = new Set(data.codes);
        $('status').textContent = 'Apuntá la cámara a un AprilTag.';
        requestAnimationFrame(sendFrame); // un cuadro a la vez
      };
      sendFrame();
    } catch (error) {
      $('status').textContent = `No se pudo iniciar: ${error.message}`;
      $('start').disabled = false;
    }
  });
}
