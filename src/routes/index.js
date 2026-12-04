const router = require('express').Router();
const auth = require('../controllers/authController');
const places = require('../controllers/placeController');
const reader = require('../controllers/readerController');
const { can } = require('../utils/auth');

router.get('/login', auth.form);
router.post('/login', auth.login);
router.post('/logout', auth.logout);

router.get('/', can('create'), places.index);
router.post('/places', can('create'), places.create);
router.get('/places/:code', can('create'), places.show);

router.get('/reader', can('read'), reader.index);
router.get('/api/contents', can('read'), reader.contents);

module.exports = router;