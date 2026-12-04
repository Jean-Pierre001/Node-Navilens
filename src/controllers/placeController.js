
const placeService = require('../services/placeService');

exports.index = (req, res) => {
  res.render('layouts/panel', {
    ...placeService.list(),
    pageTitle: 'Marcadores',
    currentPath: req.path,
    contentView: '../places'
  });
};

exports.create = (req, res) => {
  const result = placeService.create(req.body, req.session.user);
  

  res.status(result.status).render('layouts/panel', {
    ...result.data,
    pageTitle: 'Marcadores',
    currentPath: result.view === 'tag' ? `/places/${result.data.place.code}` : req.path,
    contentView: `../${result.view}`
  });
};

exports.show = (req, res) => {
  const result = placeService.show(req.params.code);

  res.status(result.status).render('layouts/panel', {
    ...result.data,
    pageTitle: result.view === 'tag' ? 'Detalle del marcador' : 'Marcadores',
    currentPath: req.path,
    contentView: `../${result.view}`
  });
};
