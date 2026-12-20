const { Router } = require('express');
const unit = require('../controllers/unit.controller');
const lesson = require('../controllers/lesson.controller');
const v = require('../validators/content.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = Router();
router.use(authenticate, authorize('teacher', 'admin'));

router.put('/:id', validate(v.updateUnit), unit.update);
router.delete('/:id', validate(v.byId), unit.remove);
router.post('/:unitId/lessons', validate(v.createLesson), lesson.create);

module.exports = router;
