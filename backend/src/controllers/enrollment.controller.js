const { Op } = require('sequelize');
const { Enrollment, User, Role } = require('../models');
const ApiError = require('../utils/ApiError');
const { getPagination, paginated } = require('../utils/pagination');
const { loadCourse, assertCanManage } = require('../services/courseAccess');
const { recalcCourseProgress } = require('../services/progress.service');

const STUDENT_ATTRS = ['id', 'firstName', 'lastName', 'email', 'avatarUrl'];

// Crea la inscripción o reactiva una abandonada. Devuelve la inscripción actualizada.
const enrollUser = async (userId, courseId) => {
  const existing = await Enrollment.findOne({ where: { userId, courseId } });
  if (existing && existing.status !== 'dropped') throw ApiError.conflict('El estudiante ya está inscrito en este curso');

  if (existing) {
    await existing.update({ status: 'active', enrolledAt: new Date(), completedAt: null });
  } else {
    await Enrollment.create({ userId, courseId });
  }
  // Conserva el progreso previo si se reinscribe
  await recalcCourseProgress(courseId, { userId });
  return Enrollment.findOne({ where: { userId, courseId } });
};

// POST /api/courses/:courseId/enroll — el estudiante se inscribe
const enroll = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  if (course.status !== 'published') throw ApiError.badRequest('Solo puedes inscribirte en cursos publicados');
  if (course.endDate && course.endDate < new Date().toISOString().slice(0, 10)) {
    throw ApiError.badRequest('El curso ya finalizó');
  }

  const enrollment = await enrollUser(req.user.id, course.id);
  res.status(201).json({ data: enrollment });
};

// DELETE /api/courses/:courseId/enroll — el estudiante abandona el curso
const unenroll = async (req, res) => {
  const enrollment = await Enrollment.findOne({
    where: { userId: req.user.id, courseId: req.params.courseId, status: { [Op.ne]: 'dropped' } },
  });
  if (!enrollment) throw ApiError.notFound('No estás inscrito en este curso');

  await enrollment.update({ status: 'dropped' });
  res.json({ data: enrollment });
};

// GET /api/courses/:courseId/students — docente/admin
const listStudents = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  assertCanManage(req.user, course);

  const { status, search } = req.query;
  const pagination = getPagination(req.query, { defaultLimit: 50 });

  const studentWhere = search
    ? {
        [Op.or]: [
          { firstName: { [Op.iLike]: `%${search}%` } },
          { lastName: { [Op.iLike]: `%${search}%` } },
          { email: { [Op.iLike]: `%${search}%` } },
        ],
      }
    : undefined;

  const result = await Enrollment.findAndCountAll({
    where: { courseId: course.id, ...(status ? { status } : { status: { [Op.ne]: 'dropped' } }) },
    include: [{ model: User, as: 'student', attributes: STUDENT_ATTRS, where: studentWhere }],
    order: [[{ model: User, as: 'student' }, 'lastName', 'ASC']],
    limit: pagination.limit,
    offset: pagination.offset,
  });

  res.json(paginated(result, pagination));
};

// POST /api/courses/:courseId/students — docente/admin inscribe a un estudiante
const addStudent = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  assertCanManage(req.user, course);

  const user = await User.findByPk(req.body.userId, { include: [{ model: Role, as: 'role' }] });
  if (!user || user.role.name !== 'student') throw ApiError.badRequest('El usuario no existe o no es estudiante');
  if (!user.isActive) throw ApiError.badRequest('El estudiante está desactivado');

  const enrollment = await enrollUser(user.id, course.id);
  res.status(201).json({ data: enrollment });
};

// DELETE /api/courses/:courseId/students/:userId — docente/admin da de baja a un estudiante
const removeStudent = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  assertCanManage(req.user, course);

  const enrollment = await Enrollment.findOne({ where: { courseId: course.id, userId: req.params.userId } });
  if (!enrollment) throw ApiError.notFound('El estudiante no está inscrito en este curso');

  await enrollment.destroy();
  res.status(204).end();
};

module.exports = { enroll, unenroll, listStudents, addStudent, removeStudent };
