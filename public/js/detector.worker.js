/* Corre el detector WASM fuera del hilo principal */
importScripts('vendor/apriltag_wasm.js');

const ready = AprilTagWasm({ locateFile: (file) => `/js/vendor/${file}` }).then((Module) => {
  const call = (name, returns, args) => Module.cwrap(name, returns, args);
  call('atagjs_init', 'number', [])();
  // decimate, sigma, hilos, refine_edges, max, return_pose, return_solutions
  call('atagjs_set_detector_options', 'number', Array(7).fill('number'))(2, 0, 1, 1, 0, 0, 0);
  return {
    Module,
    setBuffer: call('atagjs_set_img_buffer', 'number', ['number', 'number', 'number']),
    detect: call('atagjs_detect', 'number', []),
  };
});

onmessage = async ({ data: { gray, width, height } }) => {
  const { Module, setBuffer, detect } = await ready;
  const buffer = setBuffer(width, height, width);
  Module.HEAPU8.set(gray, buffer);

  // Devuelve un struct { longitud, puntero al JSON }
  const result = detect();
  const length = Module.getValue(result, 'i32');
  let detections = [];
  if (length > 0) {
    const start = Module.getValue(result + 4, 'i32');
    detections = JSON.parse(new TextDecoder().decode(Module.HEAPU8.slice(start, start + length)));
  }
  postMessage({ codes: detections.map((d) => d.id) });
};
