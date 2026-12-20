const { Router } = require('express');
const question = require('../controllers/question.controller');
const v = require('../validators/activity.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = Router();
router.use(authenticate, authorize('teacher', 'admin'));

router.put('/:id', validate(v.updateQuestion), question.update);
router.delete('/:id', validate(v.byId), question.remove);

module.exports = router;
