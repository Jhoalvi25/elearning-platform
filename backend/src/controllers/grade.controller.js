const { Op } = require('sequelize');
const { sequelize, Grade, Submission, Enrollment, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { loadCourse, loadActivity, assertCanManage, assertCanView } = require('../services/courseAccess');
const { computeCourseGrades } = require('../services/grading.service');
const { isPastDue } = require('../services/activityRules');

const STUDENT_ATTRS = ['id', 'firstName', 'lastName', 'email', 'avatarUrl'];

// PUT /api/activities/:id/grades/:studentId — el docente califica (crea o actualiza)
const upsert = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  assertCanManage(req.user, activity.course);

  const studentId = req.params.studentId;
  const { score, feedback, submissionId } = req.body;

  if (score > Number(activity.maxScore)) {
    throw ApiError.badRequest(`La nota no puede superar ${Number(activity.maxScore)}`);
  }
  const enrollment = await Enrollment.findOne({ where: { userId: studentId, courseId: activity.courseId } });
  if (!enrollment) throw ApiError.notFound('El estudiante no está inscrito en este curso');

  // Asocia la nota a la entrega indicada o, si no, a la última del estudiante (puede no haber: examen presencial)
  let submission = null;
  if (submissionId) {
    submission = await Submission.findOne({ where: { id: submissionId, activityId: activity.id, studentId } });
    if (!submission) throw ApiError.badRequest('La entrega no corresponde a este estudiante y actividad');
  } else {
    submission = await Submission.findOne({ where: { activityId: activity.id, studentId }, order: [['attempt', 'DESC']] });
  }

  const { grade, created } = await sequelize.transaction(async (transaction) => {
    const values = {
      score,
      feedback: feedback ?? null,
      submissionId: submission?.id ?? null,
      gradedById: req.user.id,
      gradedAt: new Date(),
    };
    const existing = await Grade.findOne({ where: { activityId: activity.id, studentId }, transaction });
    const saved = existing
      ? await existing.update(values, { transaction })
      : await Grade.create({ activityId: activity.id, studentId, ...values }, { transaction });
    if (submission) await submission.update({ status: 'graded' }, { transaction });
    return { grade: saved, created: !existing };
  });

  const result = await Grade.findByPk(grade.id, {
    include: [
      { model: User, as: 'student', attributes: STUDENT_ATTRS },
      { model: User, as: 'gradedBy', attributes: ['id', 'firstName', 'lastName'] },
    ],
  });
  res.status(created ? 201 : 200).json({ data: result });
};

// DELETE /api/activities/:id/grades/:studentId
const remove = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  assertCanManage(req.user, activity.course);

  const grade = await Grade.findOne({ where: { activityId: activity.id, studentId: req.params.studentId } });
  if (!grade) throw ApiError.notFound('El estudiante no tiene calificación en esta actividad');

  await sequelize.transaction(async (transaction) => {
    if (grade.submissionId) {
      const submission = await Submission.findByPk(grade.submissionId, { transaction });
      if (submission) {
        const late = isPastDue(activity, submission.submittedAt);
        await submission.update({ status: late ? 'late' : 'submitted' }, { transaction });
      }
    }
    await grade.destroy({ transaction });
  });
  res.status(204).end();
};

// GET /api/courses/:courseId/gradebook — libro de calificaciones del curso (docente/admin)
const gradebook = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  assertCanManage(req.user, course);

  const enrollments = await Enrollment.findAll({
    where: { courseId: course.id, status: { [Op.ne]: 'dropped' } },
    include: [{ model: User, as: 'student', attributes: STUDENT_ATTRS }],
    order: [[{ model: User, as: 'student' }, 'lastName', 'ASC']],
  });

  const report = await computeCourseGrades(course.id, enrollments.map((e) => e.userId));
  const byStudent = new Map(report.students.map((s) => [s.studentId, s]));

  const students = enrollments.map((e) => {
    const { studentId, ...grades } = byStudent.get(e.userId);
    return { student: e.student, progress: Number(e.progress), ...grades };
  });

  const finals = students.map((s) => s.finalGrade).filter((g) => g !== null);
  res.json({
    data: {
      course: { id: course.id, title: course.title },
      activities: report.activities,
      totalWeight: report.totalWeight,
      students,
      summary: {
        students: students.length,
        averageFinalGrade: finals.length ? Math.round((finals.reduce((a, b) => a + b, 0) / finals.length) * 100) / 100 : null,
      },
    },
  });
};

// GET /api/courses/:courseId/grades/me — notas del estudiante en el curso
const myGrades = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  const access = await assertCanView(req.user, course);
  if (!access.isEnrolled) throw ApiError.forbidden('Solo los estudiantes inscritos tienen calificaciones');

  const report = await computeCourseGrades(course.id, [req.user.id]);
  const { studentId, ...mine } = report.students[0];
  res.json({
    data: {
      course: { id: course.id, title: course.title },
      activities: report.activities,
      totalWeight: report.totalWeight,
      ...mine,
    },
  });
};

module.exports = { upsert, remove, gradebook, myGrades };
