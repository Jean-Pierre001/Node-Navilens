const readerService = require('../services/readerService');

exports.index = (req, res) => res.render('reader');

exports.contents = (req, res) => res.json(readerService.allContents());
