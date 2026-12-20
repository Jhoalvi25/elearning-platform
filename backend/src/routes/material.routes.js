const { Router } = require('express');
const material = require('../controllers/material.controller');
const v = require('../validators/content.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');

const router = Router();
const staff = authorize('teacher', 'admin');
router.use(authenticate);

// Descarga: cualquiera con acceso al curso (los permisos se comprueban en el controlador)
router.get('/:id/download', validate(v.byId), material.download);

router.put('/:id', staff, validate(v.updateMaterial), material.update);
router.delete('/:id', staff, validate(v.byId), material.remove);

module.exports = router;
