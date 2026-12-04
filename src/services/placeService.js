const { AprilTagFamily } = require('apriltag');
const config36h11 = require('apriltag/families/36h11.json');
const placeModel = require('../models/placeModel');

const family = new AprilTagFamily(config36h11);
const TOTAL_TAGS = config36h11.codes.length; // 587: IDs 0 a 586

function list(error = null, values = {}) {
  return { places: placeModel.findAll(), error, values };
}

function readContent(body = {}) {
  const field = (name) => String(body[name] ?? '').trim();
  const content = {
    title: field('title'),
    warning: field('warning'),
    description: field('description'),
    instructions: field('instructions'),
  };
  const error = content.title && content.description
    ? null
    : 'El título y la descripción son obligatorios.';
  return { content, error };
}

function create(body, user) {
  const { content, error } = readContent(body);
  const fail = (error) => ({ status: 400, view: 'places', data: list(error, content) });

  if (error) return fail(error);

  const used = new Set(placeModel.findAll().map((p) => p.code));
  let code = 0;
  while (used.has(code)) code++;
  if (code >= TOTAL_TAGS) return fail('No quedan AprilTags disponibles.');

  placeModel.insert(code, content, user.username);
  return show(code, 201);
}

function show(rawCode, status = 200) {
  const place = placeModel.findByCode(Number(rawCode));
  if (!place) return { status: 404, view: 'places', data: list('Ese tag no existe.') };
  return { status, view: 'tag', data: { place, svg: toSvg(place.code) } };
}

const isAdmin = (user) => user.permissions.includes('admin');

// El admin ve todos; el resto solo los propios
const listManageable = (user) =>
  isAdmin(user) ? placeModel.findAllWithOwner() : placeModel.findByOwner(user.username);

// Control de permisos en el servidor para editar y borrar
function findManageable(rawCode, user) {
  const place = placeModel.findByCode(Number(rawCode));
  if (!place) return { status: 404, error: 'Ese tag no existe.' };
  if (!isAdmin(user) && place.owner !== user.username) {
    return { status: 403, error: 'No tenés permiso sobre ese tag.' };
  }
  return { status: 200, place };
}

function update(rawCode, body, user) {
  const found = findManageable(rawCode, user);
  if (!found.place) return found;

  const { content, error } = readContent(body);
  if (error) return { status: 400, error, place: { ...found.place, ...content } };

  placeModel.update(found.place.code, content);
  return { status: 200 };
}

function remove(rawCode, user) {
  const found = findManageable(rawCode, user);
  if (!found.place) return found;

  placeModel.remove(found.place.code);
  return { status: 200 };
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

module.exports = { list, create, show, listManageable, findManageable, update, remove };