const { AprilTagFamily } = require('apriltag');
const config36h11 = require('apriltag/families/36h11.json');
const placeModel = require('../models/placeModel');

const family = new AprilTagFamily(config36h11);
const TOTAL_TAGS = config36h11.codes.length; // 587: IDs 0 a 586

function list(error = null, values = {}) {
  return { places: placeModel.findAll(), error, values };
}

function create(body = {}) {
  const field = (name) => String(body[name] ?? '').trim();
  const content = {
    title: field('title'),
    warning: field('warning'),
    description: field('description'),
    instructions: field('instructions'),
  };
  const fail = (error) => ({ status: 400, view: 'places', data: list(error, content) });

  if (!content.title || !content.description) return fail('El título y la descripción son obligatorios.');

  const used = new Set(placeModel.findAll().map((p) => p.code));
  let code = 0;
  while (used.has(code)) code++;
  if (code >= TOTAL_TAGS) return fail('No quedan AprilTags disponibles.');

  placeModel.insert(code, content);
  return show(code, 201);
}

function show(rawCode, status = 200) {
  const place = placeModel.findByCode(Number(rawCode));
  if (!place) return { status: 404, view: 'places', data: list('Ese tag no existe.') };
  return { status, view: 'tag', data: { place, svg: toSvg(place.code) } };
}

// render() devuelve una matriz 10x10: 'b' negro, 'w' blanco (el borde blanco es necesario)
function toSvg(code) {
  const pixels = family.render(code);
  const size = pixels.length;
  const black = pixels
    .flatMap((row, y) => row.map((p, x) => (p === 'b' ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges" role="img" aria-label="AprilTag ${code}"><rect width="${size}" height="${size}" fill="#fff"/><path d="${black}" fill="#000"/></svg>`;
}

module.exports = { list, create, show };
