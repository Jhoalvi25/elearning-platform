const { Router } = require('express');
const lesson = require('../controllers/lesson.controller');
const material = require('../controllers/material.controller');
const v = require('../validators/content.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { documentUpload, requireFile } = require('../middlewares/upload');

const router = Router();
const staff = authorize('teacher', 'admin');
router.use(authenticate);

router.get('/:id', validate(v.byId), lesson.getById);
router.put('/:id', staff, validate(v.updateLesson), lesson.update);
router.delete('/:id', staff, validate(v.byId), lesson.remove);

// Progreso del estudiante
router.post('/:id/complete', authorize('student'), validate(v.byId), lesson.complete);
router.delete('/:id/complete', authorize('student'), validate(v.byId), lesson.uncomplete);

// Materiales
router.post('/:lessonId/materials', staff, validate(v.createMaterial), material.create);
router.post('/:lessonId/materials/upload', staff, documentUpload, requireFile, validate(v.uploadMaterial), material.upload);

module.exports = router;
