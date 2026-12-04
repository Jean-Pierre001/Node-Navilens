const readerService = require('../services/readerService');

exports.index = (req, res) => {
  res.render('layouts/panel', {
    pageTitle: 'Lector',
    currentPath: req.path,
    contentView: '../reader'
  });
};

exports.contents = (req, res) => {
  res.json(readerService.allContents());
};
