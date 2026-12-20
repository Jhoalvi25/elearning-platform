const { Router } = require('express');
const ctrl = require('../controllers/user.controller');
const v = require('../validators/user.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = Router();

// Toda la gestión de usuarios es solo para administradores
router.use(authenticate, authorize('admin'));

router.get('/', validate(v.list), ctrl.list);
router.post('/', validate(v.create), ctrl.create);
router.get('/:id', validate(v.byId), ctrl.getById);
router.put('/:id', validate(v.update), ctrl.update);
router.patch('/:id/status', validate(v.setStatus), ctrl.setStatus);
router.delete('/:id', validate(v.byId), ctrl.remove);

module.exports = router;
