const { sequelize, Question, Submission, Grade, User } = require('../models');
const ApiError = require('../utils/ApiError');
const { loadActivity, loadSubmission, assertCanView, canManageCourse } = require('../services/courseAccess');
const { assertValidAnswers, autoGrade } = require('../services/grading.service');
const { submissionCheck, canRevealResults, isPastDue, ONLINE_QUESTION_TYPES } = require('../services/activityRules');
const storage = require('../services/storage');

const STUDENT_ATTRS = ['id', 'firstName', 'lastName', 'email', 'avatarUrl'];
const questionOrder = [['position', 'ASC'], ['id', 'ASC']];

const withLateFlag = (submission, activity) => ({
  ...submission.toJSON(),
  isLate: Boolean(submission.submittedAt) && isPastDue(activity, submission.submittedAt),
});

// Guarda la mejor nota automática del estudiante en la actividad
const keepBestGrade = async ({ activityId, studentId, submissionId, score }, transaction) => {
  const existing = await Grade.findOne({ where: { activityId, studentId }, transaction });
  if (!existing) {
    return Grade.create({ activityId, studentId, submissionId, score, gradedById: null, gradedAt: new Date() }, { transaction });
  }
  if (score > Number(existing.score)) {
    return existing.update({ score, submissionId, gradedById: null, gradedAt: new Date() }, { transaction });
  }
  return existing;
};

// POST /api/activities/:id/submissions — el estudiante entrega
const submit = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  const access = await assertCanView(req.user, activity.course);
  if (!access.isEnrolled) throw ApiError.forbidden('Solo los estudiantes inscritos pueden entregar');

  const questions = ONLINE_QUESTION_TYPES.includes(activity.type)
    ? await Question.findAll({ where: { activityId: activity.id }, order: questionOrder })
    : [];
  const attemptsUsed = await Submission.count({ where: { activityId: activity.id, studentId: req.user.id } });

  const now = new Date();
  const check = submissionCheck(activity, { attemptsUsed, questionsCount: questions.length }, now);
  if (!check.canSubmit) throw new ApiError(check.code, check.reason);

  const { content, fileUrl, answers } = req.body;
  if (questions.length) {
    if (!answers) throw ApiError.badRequest('Debes enviar "answers" con tus respuestas');
    if (req.file) throw ApiError.badRequest('Los cuestionarios no admiten archivos adjuntos');
    assertValidAnswers(questions, answers);
  } else if (!content && !fileUrl && !req.file) {
    throw ApiError.badRequest('Debes enviar "content", "fileUrl" o un archivo en "file"');
  }

  const result = questions.length ? autoGrade(activity, questions, answers) : null;

  // El archivo se sube antes de guardar; si la BD falla, se borra para no dejar huérfanos
  const uploaded = req.file
    ? await storage.uploadFile(
        'private',
        storage.paths.submission(activity.courseId, activity.id, req.user.id, req.file),
        req.file
      )
    : null;

  const submission = await sequelize.transaction(async (transaction) => {
    const created = await Submission.create(
      {
        activityId: activity.id,
        studentId: req.user.id,
        content,
        fileUrl,
        answers: questions.length ? answers : null,
        ...(uploaded && {
          storagePath: uploaded.storagePath,
          fileName: uploaded.fileName,
          mimeType: uploaded.mimeType,
          fileSize: uploaded.fileSize,
        }),
        attempt: attemptsUsed + 1,
        status: check.isLate ? 'late' : 'submitted',
        submittedAt: now,
      },
      { transaction }
    );

    // Cuestionario sin preguntas de desarrollo → se califica al instante
    if (result && !result.needsManualReview) {
      await keepBestGrade(
        { activityId: activity.id, studentId: req.user.id, submissionId: created.id, score: result.score },
        transaction
      );
      await created.update({ status: 'graded' }, { transaction });
    }
    return created;
  }).catch(async (err) => {
    if (uploaded) await storage.removeFiles('private', [uploaded.storagePath]);
    throw err;
  });

  const used = attemptsUsed + 1;
  res.status(201).json({
    data: {
      submission: withLateFlag(submission, activity),
      attemptsLeft: Math.max(activity.maxAttempts - used, 0),
      ...(result && {
        autoGrade: {
          score: result.score,
          maxScore: Number(activity.maxScore),
          earned: result.earned,
          totalPoints: result.totalPoints,
          needsManualReview: result.needsManualReview,
          // El detalle por pregunta solo cuando ya no quedan intentos
          ...(canRevealResults(activity, used, now) && { results: result.results }),
        },
      }),
    },
  });
};

// GET /api/activities/:id/submissions — docente: todas; estudiante: las suyas
const list = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  const access = await assertCanView(req.user, activity.course);

  const where = { activityId: activity.id };
  if (!access.canManage) where.studentId = req.user.id;
  else if (req.query.studentId) where.studentId = req.query.studentId;

  const submissions = await Submission.findAll({
    where,
    attributes: { exclude: ['answers'] },
    include: [{ model: User, as: 'student', attributes: STUDENT_ATTRS }],
    order: [[{ model: User, as: 'student' }, 'lastName', 'ASC'], ['attempt', 'ASC']],
  });

  res.json({ data: submissions.map((s) => withLateFlag(s, activity)) });
};

// GET /api/submissions/:id — detalle con respuestas (y corrección cuando corresponde)
const getById = async (req, res) => {
  const submission = await loadSubmission(req.params.id);
  const { activity } = submission;
  const isManager = canManageCourse(req.user, activity.course);
  if (!isManager && submission.studentId !== req.user.id) throw ApiError.forbidden();

  const [student, grade] = await Promise.all([
    User.findByPk(submission.studentId, { attributes: STUDENT_ATTRS }),
    Grade.findOne({ where: { activityId: activity.id, studentId: submission.studentId } }),
  ]);

  const { activity: _omit, ...base } = withLateFlag(submission, activity);
  const data = {
    ...base,
    student,
    activity: { id: activity.id, title: activity.title, type: activity.type, maxScore: Number(activity.maxScore), dueDate: activity.dueDate },
    grade: grade && {
      score: Number(grade.score),
      feedback: grade.feedback,
      gradedAt: grade.gradedAt,
      isFromThisSubmission: grade.submissionId === submission.id,
    },
  };

  if (submission.answers) {
    const questions = await Question.findAll({ where: { activityId: activity.id }, order: questionOrder });
    const result = autoGrade(activity, questions, submission.answers);
    const attemptsUsed = await Submission.count({ where: { activityId: activity.id, studentId: submission.studentId } });

    if (isManager) {
      data.questions = questions;
      data.autoGrade = result;
    } else {
      const reveal = canRevealResults(activity, attemptsUsed);
      data.questions = questions.map((q) => {
        const { correctAnswer, ...rest } = q.toJSON();
        return reveal ? { ...rest, correctAnswer } : rest;
      });
      data.autoGrade = {
        score: result.score,
        earned: result.earned,
        totalPoints: result.totalPoints,
        needsManualReview: result.needsManualReview,
        ...(reveal && { results: result.results }),
      };
    }
  }

  res.json({ data });
};

// GET /api/submissions/:id/download — enlace temporal al archivo de la entrega (autor o docente)
const download = async (req, res) => {
  const submission = await loadSubmission(req.params.id);
  const isManager = canManageCourse(req.user, submission.activity.course);
  if (!isManager && submission.studentId !== req.user.id) throw ApiError.forbidden();
  if (!submission.storagePath) throw ApiError.notFound('Esta entrega no tiene archivo adjunto');

  const url = await storage.getSignedUrl(submission.storagePath, submission.fileName);
  res.json({
    data: {
      url,
      fileName: submission.fileName,
      mimeType: submission.mimeType,
      fileSize: submission.fileSize,
      expiresIn: storage.signedUrlExpiresIn,
    },
  });
};

module.exports = { submit, list, getById, download };
