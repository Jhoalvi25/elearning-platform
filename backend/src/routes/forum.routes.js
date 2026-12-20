const { Router } = require('express');
const forum = require('../controllers/forum.controller');
const v = require('../validators/forum.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = Router();
const staff = authorize('teacher', 'admin');
router.use(authenticate);

router.put('/:id', staff, validate(v.updateForum), forum.update);
router.delete('/:id', staff, validate(v.byId), forum.remove);

router.get('/:id/threads', validate(v.listThreads), forum.listThreads);
router.post('/:id/threads', validate(v.createThread), forum.createThread);

module.exports = router;
