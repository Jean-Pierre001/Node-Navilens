const placeService = require('../services/placeService');

const MESSAGES = { editado: 'Cambios guardados.', borrado: 'Marcador borrado.' };

const renderList = (req, res, { status = 200, error = null, success = null } = {}) =>
  res.status(status).render('layouts/panel', {
    places: placeService.listManageable(req.session.user),
    isAdmin: req.session.user.permissions.includes('admin'),
    error,
    success,
    pageTitle: 'Gestionar Marcadores',
    currentPath: '/mis-marcadores',
    contentView: '../manage'
  });

const renderEdit = (res, { status, place, error = null }) =>
  res.status(status).render('layouts/panel', {
    place,
    error,
    pageTitle: 'Editar Marcador',
    currentPath: '/mis-marcadores',
    contentView: '../edit-place'
  });

exports.index = (req, res) =>
  renderList(req, res, { success: MESSAGES[req.query.ok] ?? null });

exports.edit = (req, res) => {
  const result = placeService.findManageable(req.params.code, req.session.user);
  if (!result.place) return renderList(req, res, result);
  renderEdit(res, result);
};

exports.update = (req, res) => {
  const result = placeService.update(req.params.code, req.body, req.session.user);
  if (result.place) return renderEdit(res, result); // faltan campos
  if (result.error) return renderList(req, res, result);
  res.redirect('/mis-marcadores?ok=editado');
};

exports.destroy = (req, res) => {
  const result = placeService.remove(req.params.code, req.session.user);
  if (result.error) return renderList(req, res, result);
  res.redirect('/mis-marcadores?ok=borrado');
};