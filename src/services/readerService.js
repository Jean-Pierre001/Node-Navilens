const placeModel = require('../models/placeModel');

// Se entrega todo junto para que el teléfono busque localmente (y luego funcione sin conexión)
const allContents = () => placeModel.findAll();

module.exports = { allContents };
