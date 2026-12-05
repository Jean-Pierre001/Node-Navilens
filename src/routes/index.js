const fs = require('fs/promises')
const path = require('path')
const router = require('express').Router();
const auth = require('../controllers/authController');
const places = require('../controllers/placeController');
const reader = require('../controllers/readerController');
const manage = require('../controllers/manageController');
const { can } = require('../utils/auth');

router.get('/login', auth.form);
router.post('/login', auth.login);
router.post('/logout', auth.logout);

router.get('/', can('create'), places.index);
router.post('/places', can('create'), places.create);
router.get('/places/:code', can('create'), places.show);

router.get('/mis-marcadores', can('create'), manage.index);
router.get('/mis-marcadores/:code/editar', can('create'), manage.edit);
router.post('/mis-marcadores/:code', can('create'), manage.update);
router.post('/mis-marcadores/:code/borrar', can('create'), manage.destroy);

router.get('/reader', can('read'), reader.index);
router.get('/api/contents', can('read'), reader.contents);

module.exports = router;