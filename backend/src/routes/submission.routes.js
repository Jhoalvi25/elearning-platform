const { Router } = require('express');
const submission = require('../controllers/submission.controller');
const v = require('../validators/activity.validator');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');

const router = Router();
router.use(authenticate);

router.get('/:id', validate(v.byId), submission.getById);
router.get('/:id/download', validate(v.byId), submission.download);

module.exports = router;
