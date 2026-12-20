const { Router } = require('express');
const activity = require('../controllers/activity.controller');
const question = require('../controllers/question.controller');
const submission = require('../controllers/submission.controller');
const grade = require('../controllers/grade.controller');
const v = require('../validators/activity.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize } = require('../middlewares/auth');
const { documentUpload, parseJsonFields } = require('../middlewares/upload');

const router = Router();
const staff = authorize('teacher', 'admin');
router.use(authenticate);

// Pendientes del usuario (antes de "/:id" para que no se interprete como un id)
router.get('/pending', activity.pending);

// Actividad
router.get('/:id', validate(v.byId), activity.getById);
router.put('/:id', staff, validate(v.updateActivity), activity.update);
router.delete('/:id', staff, validate(v.removeActivity), activity.remove);

// Preguntas (cuestionarios / exámenes)
router.post('/:id/questions', staff, validate(v.createQuestion), question.create);

// Entregas
// Acepta JSON o multipart/form-data (con archivo en "file")
router.post('/:id/submissions', authorize('student'), documentUpload, parseJsonFields('answers'), validate(v.submit), submission.submit);
router.get('/:id/submissions', validate(v.listSubmissions), submission.list);
router.get('/:id/roster', staff, validate(v.byId), activity.roster);

// Calificaciones
router.put('/:id/grades/:studentId', staff, validate(v.grade), grade.upsert);
router.delete('/:id/grades/:studentId', staff, validate(v.removeGrade), grade.remove);

module.exports = router;
