const placeService = require('../services/placeService');

exports.index = (req, res) => res.render('places', placeService.list());

exports.create = (req, res) => {
  const result = placeService.create(req.body);
  res.status(result.status).render(result.view, result.data);
};

exports.show = (req, res) => {
  const result = placeService.show(req.params.code);
  res.status(result.status).render(result.view, result.data);
};
