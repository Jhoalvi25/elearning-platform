// Validadores de actividades, preguntas, entregas y calificaciones
const { body, query } = require('express-validator');
const { idParam } = require('./common');

const ACTIVITY_TYPES = ['assignment', 'quiz', 'exam', 'project'];
const QUESTION_TYPES = ['multiple_choice', 'true_false', 'short_answer', 'essay'];

const opt = (chain, optional) => (optional ? chain.optional() : chain);

const activityFields = (optional) => [
  opt(body('title'), optional)
    .isString().trim().isLength({ min: 3, max: 200 }).withMessage('El título debe tener entre 3 y 200 caracteres'),
  body('description').optional({ values: 'null' }).isString().isLength({ max: 20000 }),
  body('type').optional().isIn(ACTIVITY_TYPES).withMessage(`Tipo inválido (${ACTIVITY_TYPES.join(', ')})`),
  body('unitId').optional({ values: 'null' }).isInt({ min: 1 }).withMessage('Unidad inválida').toInt(),
  body('maxScore').optional().isFloat({ gt: 0, max: 1000 }).withMessage('maxScore debe estar entre 0 y 1000').toFloat(),
  body('weight').optional().isFloat({ min: 0, max: 100 }).withMessage('weight debe estar entre 0 y 100').toFloat(),
  body('availableFrom').optional({ values: 'null' }).isISO8601().withMessage('Fecha de apertura inválida'),
  body('dueDate').optional({ values: 'null' }).isISO8601().withMessage('Fecha de entrega inválida'),
  body('allowLate').optional().isBoolean().toBoolean(),
  body('maxAttempts').optional().isInt({ min: 1, max: 20 }).withMessage('maxAttempts debe estar entre 1 y 20').toInt(),
  body('isPublished').optional().isBoolean().toBoolean(),
];

const questionFields = (optional) => [
  opt(body('statement'), optional).isString().trim().notEmpty().withMessage('El enunciado es obligatorio'),
  opt(body('type'), optional).isIn(QUESTION_TYPES).withMessage(`Tipo inválido (${QUESTION_TYPES.join(', ')})`),
  body('options').optional({ values: 'null' }).isArray({ max: 20 }).withMessage('options debe ser una lista'),
  body('correctAnswer').optional({ values: 'null' }),
  body('points').optional().isFloat({ gt: 0, max: 1000 }).withMessage('points debe ser mayor que 0').toFloat(),
  body('position').optional().isInt({ min: 0 }).toInt(),
];

module.exports = {
  listByCourse: [idParam('courseId')],
  createActivity: [idParam('courseId'), ...activityFields(false)],
  updateActivity: [idParam(), ...activityFields(true)],
  byId: [idParam()],
  removeActivity: [idParam(), query('force').optional().isBoolean().toBoolean()],

  createQuestion: [idParam(), ...questionFields(false)],
  updateQuestion: [idParam(), ...questionFields(true)],

  submit: [
    idParam(),
    body('content').optional({ values: 'null' }).isString().isLength({ max: 50000 }),
    body('fileUrl').optional({ values: 'null' }).isURL().withMessage('URL del archivo inválida'),
    body('answers').optional({ values: 'null' }).isObject().withMessage('answers debe ser un objeto'),
  ],
  listSubmissions: [idParam(), query('studentId').optional().isInt({ min: 1 }).toInt()],

  grade: [
    idParam(),
    idParam('studentId'),
    body('score').isFloat({ min: 0 }).withMessage('score debe ser un número >= 0').toFloat(),
    body('feedback').optional({ values: 'null' }).isString().isLength({ max: 10000 }),
    body('submissionId').optional({ values: 'null' }).isInt({ min: 1 }).toInt(),
  ],
  removeGrade: [idParam(), idParam('studentId')],
};
