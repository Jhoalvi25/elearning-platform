const { Question, Submission } = require('../models');
const ApiError = require('../utils/ApiError');
const { compact } = require('../utils/object');
const { loadActivity, loadQuestion, assertCanManage } = require('../services/courseAccess');
const { assertValidQuestion } = require('../services/grading.service');
const { ONLINE_QUESTION_TYPES } = require('../services/activityRules');

const clean = (question) => {
  const { activity, ...data } = question.toJSON();
  return data;
};

// Si ya hay entregas, cambiar preguntas invalidaría las notas automáticas
const assertEditable = async (activityId) => {
  if (await Submission.count({ where: { activityId } })) {
    throw ApiError.conflict('No se pueden modificar las preguntas de una actividad que ya tiene entregas');
  }
};

const shape = (q) => ({
  type: q.type,
  options: q.type === 'multiple_choice' ? q.options : null,
  correctAnswer: q.type === 'essay' ? null : q.correctAnswer,
});

// POST /api/activities/:id/questions
const create = async (req, res) => {
  const activity = await loadActivity(req.params.id);
  assertCanManage(req.user, activity.course);
  if (!ONLINE_QUESTION_TYPES.includes(activity.type)) {
    throw ApiError.badRequest('Solo los cuestionarios y exámenes tienen preguntas');
  }
  await assertEditable(activity.id);

  const { statement, type, options, correctAnswer, points, position } = req.body;
  const normalized = shape({ type, options, correctAnswer });
  assertValidQuestion(normalized);

  const next = ((await Question.max('position', { where: { activityId: activity.id } })) ?? 0) + 1;
  const question = await Question.create({
    activityId: activity.id,
    statement,
    ...normalized,
    points,
    position: position ?? next,
  });
  res.status(201).json({ data: question });
};

// PUT /api/questions/:id
const update = async (req, res) => {
  const question = await loadQuestion(req.params.id);
  assertCanManage(req.user, question.activity.course);
  await assertEditable(question.activityId);

  const { statement, type, options, correctAnswer, points, position } = req.body;
  const merged = { ...question.get(), ...compact({ type, options, correctAnswer }) };
  const normalized = shape(merged);
  assertValidQuestion(normalized);

  await question.update({ ...compact({ statement, points, position }), ...normalized });
  res.json({ data: clean(question) });
};

// DELETE /api/questions/:id
const remove = async (req, res) => {
  const question = await loadQuestion(req.params.id);
  const { activity } = question;
  assertCanManage(req.user, activity.course);
  await assertEditable(activity.id);

  if (activity.isPublished && activity.type === 'quiz' && (await Question.count({ where: { activityId: activity.id } })) === 1) {
    throw ApiError.badRequest('Un cuestionario publicado debe tener al menos una pregunta');
  }

  await question.destroy();
  res.status(204).end();
};

module.exports = { create, update, remove };
