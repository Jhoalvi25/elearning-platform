const { Op } = require('sequelize');
const { Course, Enrollment, Unit, Lesson, LessonMaterial, Activity, Question, Submission, Forum, ForumThread, ForumPost, Announcement } = require('../models');
const ApiError = require('../utils/ApiError');

/**
 * Reglas de acceso a un curso:
 *  - Gestionar (editar contenido, ver alumnos): el docente del curso o un admin.
 *  - Ver contenido: quien gestiona o un estudiante inscrito (no "dropped").
 *  - Un curso en borrador solo lo ve quien lo gestiona.
 */

const isAdmin = (user) => user?.role?.name === 'admin';

const canManageCourse = (user, course) => Boolean(user) && (isAdmin(user) || course.teacherId === user.id);

const findEnrollment = (user, courseId) =>
  user
    ? Enrollment.findOne({ where: { userId: user.id, courseId, status: { [Op.ne]: 'dropped' } } })
    : null;

const resolveAccess = async (user, course) => {
  const canManage = canManageCourse(user, course);
  const enrollment = canManage ? null : await findEnrollment(user, course.id);
  const visible = canManage || course.status !== 'draft';
  return {
    canManage,
    isEnrolled: Boolean(enrollment),
    enrollment,
    canViewContent: visible && (canManage || Boolean(enrollment)),
  };
};

const assertCanManage = (user, course) => {
  if (!canManageCourse(user, course)) {
    throw ApiError.forbidden('Solo el docente del curso o un administrador puede hacer esto');
  }
};

const assertCanView = async (user, course) => {
  const access = await resolveAccess(user, course);
  if (!access.canManage && course.status === 'draft') throw ApiError.notFound('Curso no encontrado');
  if (!access.canViewContent) throw ApiError.forbidden('Debes estar inscrito en el curso para ver su contenido');
  return access;
};

// ----- Cargadores: traen el recurso junto con su curso (para comprobar permisos) -----

const loadCourse = async (id) => {
  const course = await Course.findByPk(id);
  if (!course) throw ApiError.notFound('Curso no encontrado');
  return course;
};

const loadUnit = async (id) => {
  const unit = await Unit.findByPk(id, { include: [{ model: Course, as: 'course' }] });
  if (!unit) throw ApiError.notFound('Unidad no encontrada');
  return unit;
};

const loadLesson = async (id) => {
  const lesson = await Lesson.findByPk(id, {
    include: [{ model: Unit, as: 'unit', include: [{ model: Course, as: 'course' }] }],
  });
  if (!lesson) throw ApiError.notFound('Clase no encontrada');
  return lesson;
};

const loadMaterial = async (id) => {
  const material = await LessonMaterial.findByPk(id, {
    include: [
      { model: Lesson, as: 'lesson', include: [{ model: Unit, as: 'unit', include: [{ model: Course, as: 'course' }] }] },
    ],
  });
  if (!material) throw ApiError.notFound('Material no encontrado');
  return material;
};

const withCourse = { model: Course, as: 'course' };

const loadActivity = async (id) => {
  const activity = await Activity.findByPk(id, { include: [withCourse] });
  if (!activity) throw ApiError.notFound('Actividad no encontrada');
  return activity;
};

const loadQuestion = async (id) => {
  const question = await Question.findByPk(id, { include: [{ model: Activity, as: 'activity', include: [withCourse] }] });
  if (!question) throw ApiError.notFound('Pregunta no encontrada');
  return question;
};

const loadSubmission = async (id) => {
  const submission = await Submission.findByPk(id, { include: [{ model: Activity, as: 'activity', include: [withCourse] }] });
  if (!submission) throw ApiError.notFound('Entrega no encontrada');
  return submission;
};

const forumWithCourse = { model: Forum, as: 'forum', include: [withCourse] };

const loadForum = async (id) => {
  const forum = await Forum.findByPk(id, { include: [withCourse] });
  if (!forum) throw ApiError.notFound('Foro no encontrado');
  return forum;
};

const loadThread = async (id) => {
  const thread = await ForumThread.findByPk(id, { include: [forumWithCourse] });
  if (!thread) throw ApiError.notFound('Hilo no encontrado');
  return thread;
};

const loadPost = async (id) => {
  const post = await ForumPost.findByPk(id, { include: [{ model: ForumThread, as: 'thread', include: [forumWithCourse] }] });
  if (!post) throw ApiError.notFound('Mensaje no encontrado');
  return post;
};

const loadAnnouncement = async (id) => {
  const announcement = await Announcement.findByPk(id, { include: [withCourse] });
  if (!announcement) throw ApiError.notFound('Anuncio no encontrado');
  return announcement;
};

module.exports = {
  isAdmin,
  canManageCourse,
  resolveAccess,
  assertCanManage,
  assertCanView,
  loadCourse,
  loadUnit,
  loadLesson,
  loadMaterial,
  loadActivity,
  loadQuestion,
  loadSubmission,
  loadForum,
  loadThread,
  loadPost,
  loadAnnouncement,
};
