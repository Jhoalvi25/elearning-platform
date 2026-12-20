const { Router } = require('express');
const course = require('../controllers/course.controller');
const enrollment = require('../controllers/enrollment.controller');
const unit = require('../controllers/unit.controller');
const activity = require('../controllers/activity.controller');
const grade = require('../controllers/grade.controller');
const va = require('../validators/activity.validator');
const forum = require('../controllers/forum.controller');
const announcement = require('../controllers/announcement.controller');
const vf = require('../validators/forum.validator');
const v = require('../validators/course.validator');
const ve = require('../validators/enrollment.validator');
const vc = require('../validators/content.validator');
const validate = require('../middlewares/validate');
const { authenticate, authorize, optionalAuth } = require('../middlewares/auth');
const { imageUpload, requireFile } = require('../middlewares/upload');

const router = Router();
const staff = [authenticate, authorize('teacher', 'admin')];

// ----- Cursos -----
router.get('/', optionalAuth, validate(v.list), course.list);
router.get('/mine', authenticate, course.mine); // antes de /:idOrSlug
router.get('/:idOrSlug', optionalAuth, validate(v.detail), course.detail);
router.post('/', staff, validate(v.create), course.create);
router.put('/:id', staff, validate(v.update), course.update);
router.delete('/:id', staff, validate(v.byId), course.remove);
router.put('/:id/thumbnail', staff, imageUpload, requireFile, validate(v.byId), course.uploadThumbnail);

// ----- Inscripción del propio estudiante -----
router.post('/:courseId/enroll', authenticate, authorize('student'), validate(ve.byCourse), enrollment.enroll);
router.delete('/:courseId/enroll', authenticate, authorize('student'), validate(ve.byCourse), enrollment.unenroll);

// ----- Gestión de estudiantes (docente del curso / admin) -----
router.get('/:courseId/students', staff, validate(ve.listStudents), enrollment.listStudents);
router.post('/:courseId/students', staff, validate(ve.addStudent), enrollment.addStudent);
router.delete('/:courseId/students/:userId', staff, validate(ve.removeStudent), enrollment.removeStudent);

// ----- Unidades del curso -----
router.get('/:courseId/units', authenticate, validate(vc.listUnits), unit.list);
router.post('/:courseId/units', staff, validate(vc.createUnit), unit.create);

// ----- Actividades del curso -----
router.get('/:courseId/activities', authenticate, validate(va.listByCourse), activity.list);
router.post('/:courseId/activities', staff, validate(va.createActivity), activity.create);

// ----- Calificaciones -----
router.get('/:courseId/gradebook', staff, validate(va.listByCourse), grade.gradebook);
router.get('/:courseId/grades/me', authenticate, authorize('student'), validate(va.listByCourse), grade.myGrades);

// ----- Foros y anuncios -----
router.get('/:courseId/forums', authenticate, validate(vf.byCourse), forum.list);
router.post('/:courseId/forums', staff, validate(vf.createForum), forum.create);
router.get('/:courseId/announcements', authenticate, validate(vf.byCourse), announcement.list);
router.post('/:courseId/announcements', staff, validate(vf.createAnnouncement), announcement.create);

module.exports = router;
