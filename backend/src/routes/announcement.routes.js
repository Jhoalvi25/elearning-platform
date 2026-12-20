const { Router } = require('express');
const announcement = require('../controllers/announcement.controller');
const v = require('../validators/forum.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = Router();
router.use(authenticate);

router.get('/feed', validate(v.feed), announcement.feed);
router.put('/:id', authorize('teacher', 'admin'), validate(v.updateAnnouncement), announcement.update);
router.delete('/:id', authorize('teacher', 'admin'), validate(v.byId), announcement.remove);

module.exports = router;
