const router = require('express').Router();
const places = require('../controllers/placeController');
const reader = require('../controllers/readerController');

router.get('/', places.index);
router.post('/places', places.create);
router.get('/places/:code', places.show);
router.get('/reader', reader.index);
router.get('/api/contents', reader.contents);

module.exports = router;
