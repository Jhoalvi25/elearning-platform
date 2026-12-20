const { Router } = require('express');
const post = require('../controllers/post.controller');
const v = require('../validators/forum.validator');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');

const router = Router();
router.use(authenticate);

router.put('/:id', validate(v.updatePost), post.update);
router.delete('/:id', validate(v.byId), post.remove);

module.exports = router;
