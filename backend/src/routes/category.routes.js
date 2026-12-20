const { Router } = require('express');
const ctrl = require('../controllers/category.controller');
const v = require('../validators/category.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = Router();
const adminOnly = [authenticate, authorize('admin')];

router.get('/', ctrl.list);
router.post('/', adminOnly, validate(v.create), ctrl.create);
router.put('/:id', adminOnly, validate(v.update), ctrl.update);
router.delete('/:id', adminOnly, validate(v.byId), ctrl.remove);

module.exports = router;
