const { Op, QueryTypes } = require('sequelize');
const { sequelize, Activity, Unit, Course, Question, Submission, Grade, Enrollment, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { compact } = require('../utils/object');
const { round2 } = require('../services/grading.service');
const { isAdmin, loadCourse, loadActivity, assertCanManage, assertCanView } = require('../services/courseAccess');
const { isAvailable, isPastDue, submissionCheck, studentStatus, ONLINE_QUESTION_TYPES } = require('../services/activityRules');
const storage = require('../services/storage');

const clean = (activity) => {
  const { course, ...data } = activity.toJSON();
  return data;
};

const unitInclude = { model: Unit, as: 'unit', attributes: ['id', 'title'] };

const assertUnitInCourse = async (unitId, courseId) => {
  if (!unitId) return;
  const unit = await Unit.findByPk(unitId);
  if (!unit || unit.courseId !== courseId) throw ApiError.badRequest('La unidad no pertenece a este curso');
};

const assertDates = (availableFrom, dueDate) => {
  if (availableFrom && dueDate && new Date(dueDate) <= new Date(availableFrom)) {
    throw ApiError.badRequest('La fecha de entrega debe ser posterior a la de apertura');
  }
};

// La suma de pesos de las actividades de un curso no puede pasar de 100%
const assertWeightBudget = async (courseId, weight, excludeId) => {
  if (!weight) return;
  const where = { courseId };
  if (excludeId) where.id = { [Op.ne]: excludeId };
  const used = Number((await Activity.sum('weight', { where })) || 0);
  if (used + weight > 100) {
    throw ApiError.badRequest(`La suma de pesos del curso superaría el 100% (ya asignado: ${used}%, disponible: ${round2(100 - used)}%)`);
  }
};

const assertQuizHasQuestions = async (activity) => {
  if (activity.isPublished && activity.type === 'quiz') {
    const count = activity.id ? await Question.count({ where: { activityId: activity.id } }) : 0;
    if (count === 0) throw ApiError.badRequest('Agrega al menos una pregunta antes de publicar el cuestionario');
  }
};

// GET /api/courses/:courseId/activities
const list = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  const access = await assertCanView(req.user, course);

  const activities = await Activity.findAll({
    where: { courseId: course.id, ...(!access.canManage && { isPublished: true }) },
    include: [unitInclude],
    order: [['dueDate', 'ASC NULLS LAST'], ['id', 'ASC']],
  });
  const ids = activities.map((a) => a.id);
  const now = new Date();

  if (access.canManage) {
    // Estadísticas para el docente
    const [enrolled, stats] = await Promise.all([
      Enrollment.count({ where: { courseId: course.id, status: { [Op.ne]: 'dropped' } } }),
      ids.length
        ? sequelize.query(
            `SELECT a.id,
                    (SELECT COUNT(DISTINCT s.student_id)::int FROM submissions s WHERE s.activity_id = a.id) AS submitted,
                    (SELECT COUNT(*)::int FROM grades g WHERE g.activity_id = a.id) AS graded,
                    (SELECT ROUND(AVG(g.score), 2) FROM grades g WHERE g.activity_id = a.id) AS average
             FROM activities a WHERE a.id IN (:ids)`,
            { replacements: { ids }, type: QueryTypes.SELECT }
          )
        : [],
    ]);
    const byId = new Map(stats.map((s) => [s.id, s]));
    const data = activities.map((a) => {
      const s = byId.get(a.id);
      return {
        ...a.toJSON(),
        stats: {
          enrolledStudents: enrolled,
          studentsSubmitted: s.submitted,
          graded: s.graded,
          averageScore: s.average === null ? null : Number(s.average),
        },
      };
    });
    return res.json({ data });
  }

  // Vista del estudiante: su estado en cada actividad
  const [subs, grades] = await Promise.all([
    Submission.findAll({ where: { activityId: ids, studentId: req.user.id }, attributes: ['activityId'] }),
    Grade.findAll({ where: { activityId: ids, studentId: req.user.id } }),
  ]);
  const attempts = subs.reduce((m, s) => m.set(s.activityId, (m.get(s.activityId) || 0) + 1), new Map());
  const gradeMap = new Map(grades.map((g) => [g.activityId, g]));

  const data = activities.map((a) => {
    const attemptsUsed = attempts.get(a.id) || 0;
    const g = gradeMap.get(a.id);
    return {
      ...a.toJSON(),
      isAvailable: isAvailable(a, now),
      myStatus: studentStatus(a, { attemptsUsed, hasGrade: Boolean(g) }, now),
      attemptsUsed,
      grade: g ? { score: Number(g.score), feedback: g.feedback, gradedAt: g.gradedAt } : null,
    };
  });
  return res.json({ data });
};

// GET /api/activities/:id
const getById = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  const access = await assertCanView(req.user, activity.course);
  if (!activity.isPublished && !access.canManage) throw ApiError.notFound('Actividad no encontrada');

  const order = [['position', 'ASC'], ['id', 'ASC']];
  const data = { ...clean(activity), course: { id: activity.course.id, title: activity.course.title } };

  if (access.canManage) {
    data.questions = await Question.findAll({ where: { activityId: activity.id }, order });
    return res.json({ data });
  }

  // Estudiante
  const now = new Date();
  const [submissions, grade, questionsCount] = await Promise.all([
    Submission.findAll({
      where: { activityId: activity.id, studentId: req.user.id },
      attributes: ['id', 'attempt', 'status', 'submittedAt'],
      order: [['attempt', 'ASC']],
    }),
    Grade.findOne({ where: { activityId: activity.id, studentId: req.user.id } }),
    Question.count({ where: { activityId: activity.id } }),
  ]);
  const attemptsUsed = submissions.length;
  const check = access.isEnrolled
    ? submissionCheck(activity, { attemptsUsed, questionsCount }, now)
    : { canSubmit: false, reason: 'No estás inscrito' };

  // Las preguntas (sin respuestas correctas) solo se muestran si la actividad está abierta
  data.questions = isAvailable(activity, now)
    ? await Question.scope('forStudent').findAll({ where: { activityId: activity.id }, order })
    : [];
  Object.assign(data, {
    isAvailable: isAvailable(activity, now),
    myStatus: studentStatus(activity, { attemptsUsed, hasGrade: Boolean(grade) }, now),
    attemptsUsed,
    attemptsLeft: Math.max(activity.maxAttempts - attemptsUsed, 0),
    canSubmit: check.canSubmit,
    cannotSubmitReason: check.reason,
    mySubmissions: submissions,
    grade: grade ? { score: Number(grade.score), feedback: grade.feedback, gradedAt: grade.gradedAt } : null,
  });
  return res.json({ data });
};

// POST /api/courses/:courseId/activities
const create = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  assertCanManage(req.user, course);

  const { title, description, type, unitId, maxScore, weight, availableFrom, dueDate, allowLate, maxAttempts, isPublished } =
    req.body;

  await assertUnitInCourse(unitId, course.id);
  assertDates(availableFrom, dueDate);
  await assertWeightBudget(course.id, weight);
  await assertQuizHasQuestions({ type: type || 'assignment', isPublished });

  const activity = await Activity.create(
    compact({ courseId: course.id, title, description, type, unitId, maxScore, weight, availableFrom, dueDate, allowLate, maxAttempts, isPublished })
  );
  res.status(201).json({ data: await Activity.findByPk(activity.id, { include: [unitInclude] }) });
};

// PUT /api/activities/:id
const update = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  assertCanManage(req.user, activity.course);

  const { title, description, type, unitId, maxScore, weight, availableFrom, dueDate, allowLate, maxAttempts, isPublished } =
    req.body;
  const changes = compact({ title, description, type, unitId, maxScore, weight, availableFrom, dueDate, allowLate, maxAttempts, isPublished });
  const merged = { ...activity.get(), ...changes };

  if (changes.unitId) await assertUnitInCourse(changes.unitId, activity.courseId);
  assertDates(merged.availableFrom, merged.dueDate);
  if (changes.weight !== undefined) await assertWeightBudget(activity.courseId, changes.weight, activity.id);

  if (changes.type && changes.type !== activity.type) {
    if (await Submission.count({ where: { activityId: activity.id } })) {
      throw ApiError.conflict('No se puede cambiar el tipo de una actividad que ya tiene entregas');
    }
  }
  if (changes.maxScore !== undefined) {
    const highest = Number((await Grade.max('score', { where: { activityId: activity.id } })) || 0);
    if (highest > changes.maxScore) {
      throw ApiError.badRequest(`Hay calificaciones de hasta ${highest}; maxScore no puede ser menor`);
    }
  }
  await assertQuizHasQuestions(merged);

  await activity.update(changes);
  res.json({ data: await Activity.findByPk(activity.id, { include: [unitInclude] }) });
};

// DELETE /api/activities/:id[?force=true] — con entregas solo un admin puede forzar el borrado
const remove = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  assertCanManage(req.user, activity.course);

  const submissions = await Submission.count({ where: { activityId: activity.id } });
  if (submissions > 0 && !(isAdmin(req.user) && req.query.force === true)) {
    throw ApiError.conflict(
      `La actividad tiene ${submissions} entrega(s). Despublícala en lugar de eliminarla (un admin puede forzar con ?force=true).`
    );
  }

  await activity.destroy();
  await storage.removePrefix('private', storage.paths.activityPrefix(activity.courseId, activity.id));
  res.status(204).end();
};

const STUDENT_ATTRS = ['id', 'firstName', 'lastName', 'email', 'avatarUrl'];
const courseBrief = { model: Course, as: 'course', attributes: ['id', 'title', 'slug'] };
const PENDING_LIMIT = 10;

// Estudiante: actividades por entregar en sus cursos activos (sin entregas ni nota), por fecha límite
const pendingForStudent = async (user, now) => {
  const enrollments = await Enrollment.findAll({ where: { userId: user.id, status: 'active' }, attributes: ['courseId'] });
  const courseIds = enrollments.map((e) => e.courseId);
  if (!courseIds.length) return [];

  const activities = await Activity.findAll({
    where: {
      courseId: courseIds,
      isPublished: true,
      [Op.and]: [
        sequelize.literal(`NOT EXISTS (SELECT 1 FROM submissions s WHERE s.activity_id = "Activity"."id" AND s.student_id = ${Number(user.id)})`),
        sequelize.literal(`NOT EXISTS (SELECT 1 FROM grades g WHERE g.activity_id = "Activity"."id" AND g.student_id = ${Number(user.id)})`),
      ],
    },
    include: [{ ...courseBrief, where: { status: 'published' } }],
    attributes: {
      include: [[sequelize.literal('(SELECT COUNT(*)::int FROM questions q WHERE q.activity_id = "Activity"."id")'), 'questionsCount']],
    },
    order: [['dueDate', 'ASC NULLS LAST'], ['id', 'ASC']],
  });

  return activities
    .map((a) => ({ a, status: studentStatus(a, { attemptsUsed: 0, hasGrade: false }, now) }))
    .filter(({ a, status }) => {
      // Exámenes sin preguntas = presenciales: no hay nada que entregar en línea
      if (ONLINE_QUESTION_TYPES.includes(a.type) && a.get('questionsCount') === 0) return false;
      return status === 'pending' || status === 'late_allowed';
    })
    .slice(0, PENDING_LIMIT)
    .map(({ a, status }) => {
      const { questionsCount, ...data } = a.toJSON();
      return { ...data, myStatus: status };
    });
};

// Docente/admin: actividades con entregas sin calificar (de estudiantes que siguen inscritos)
const pendingForStaff = async (user) => {
  const rows = await sequelize.query(
    `SELECT a.id, COUNT(DISTINCT s.student_id)::int AS "toGrade", MIN(s.submitted_at) AS "oldestSubmissionAt"
       FROM activities a
       JOIN courses c ON c.id = a.course_id
       JOIN submissions s ON s.activity_id = a.id
       JOIN enrollments e ON e.course_id = a.course_id AND e.user_id = s.student_id AND e.status <> 'dropped'
       LEFT JOIN grades g ON g.activity_id = a.id AND g.student_id = s.student_id
      WHERE g.id IS NULL AND (:all OR c.teacher_id = :userId)
      GROUP BY a.id
      ORDER BY MIN(s.submitted_at) ASC
      LIMIT :limit`,
    { replacements: { all: isAdmin(user), userId: user.id, limit: PENDING_LIMIT }, type: QueryTypes.SELECT }
  );
  if (!rows.length) return [];

  const activities = await Activity.findAll({ where: { id: rows.map((r) => r.id) }, include: [courseBrief] });
  const byId = new Map(activities.map((a) => [a.id, a]));
  return rows.map((r) => ({ ...byId.get(r.id).toJSON(), toGrade: r.toGrade, oldestSubmissionAt: r.oldestSubmissionAt }));
};

// GET /api/activities/pending — estudiante: por entregar; docente/admin: por calificar
const pending = async (req, res) => {
  const data = req.user.role.name === 'student' ? await pendingForStudent(req.user, new Date()) : await pendingForStaff(req.user);
  res.json({ data });
};

// GET /api/activities/:id/roster — docente/admin: cada inscrito con sus entregas y su nota en la actividad
const roster = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  assertCanManage(req.user, activity.course);

  const [enrollments, submissions, grades] = await Promise.all([
    Enrollment.findAll({
      where: { courseId: activity.courseId, status: { [Op.ne]: 'dropped' } },
      include: [{ model: User, as: 'student', attributes: STUDENT_ATTRS }],
      order: [[{ model: User, as: 'student' }, 'lastName', 'ASC'], [{ model: User, as: 'student' }, 'firstName', 'ASC']],
    }),
    Submission.findAll({
      where: { activityId: activity.id },
      attributes: ['id', 'studentId', 'attempt', 'status', 'submittedAt', 'fileName', 'fileUrl'],
      order: [['attempt', 'ASC']],
    }),
    Grade.findAll({ where: { activityId: activity.id } }),
  ]);

  const subsByStudent = submissions.reduce((m, s) => m.set(s.studentId, [...(m.get(s.studentId) || []), s]), new Map());
  const gradeByStudent = new Map(grades.map((g) => [g.studentId, g]));

  const students = enrollments.map((e) => {
    const subs = (subsByStudent.get(e.userId) || []).map((s) => {
      const { studentId, ...rest } = s.toJSON();
      return { ...rest, isLate: Boolean(s.submittedAt) && isPastDue(activity, s.submittedAt) };
    });
    const g = gradeByStudent.get(e.userId);
    return {
      student: e.student,
      attemptsUsed: subs.length,
      submissions: subs,
      latestSubmission: subs.at(-1) ?? null,
      grade: g
        ? { score: Number(g.score), feedback: g.feedback, gradedAt: g.gradedAt, submissionId: g.submissionId, isAutomatic: g.gradedById === null }
        : null,
    };
  });

  const scores = students.filter((s) => s.grade).map((s) => s.grade.score);
  res.json({
    data: {
      students,
      summary: {
        enrolled: students.length,
        submitted: students.filter((s) => s.attemptsUsed > 0).length,
        graded: scores.length,
        toGrade: students.filter((s) => s.attemptsUsed > 0 && !s.grade).length,
        averageScore: scores.length ? round2(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      },
    },
  });
};

module.exports = { list, getById, create, update, remove, pending, roster };
