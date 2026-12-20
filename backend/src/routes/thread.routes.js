const { Router } = require('express');
const thread = require('../controllers/thread.controller');
const v = require('../validators/forum.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = Router();
router.use(authenticate);

router.get('/:id', validate(v.byId), thread.getById);
router.put('/:id', validate(v.updateThread), thread.update);
router.patch('/:id/moderate', authorize('teacher', 'admin'), validate(v.moderateThread), thread.moderate);
router.delete('/:id', validate(v.byId), thread.remove);
router.post('/:id/posts', validate(v.createPost), thread.reply);

module.exports = router;
