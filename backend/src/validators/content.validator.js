// Validadores de unidades, clases y materiales
const { body } = require('express-validator');
const { idParam } = require('./common');

const opt = (chain, optional) => (optional ? chain.optional() : chain);

const title = (optional) =>
  opt(body('title'), optional)
    .isString().trim().isLength({ min: 1, max: 200 }).withMessage('El título debe tener entre 1 y 200 caracteres');

const position = body('position').optional().isInt({ min: 0 }).withMessage('Posición inválida').toInt();

const unitFields = (optional) => [title(optional), body('description').optional({ values: 'null' }).isString(), position];

const lessonFields = (optional) => [
  title(optional),
  body('content').optional({ values: 'null' }).isString(),
  body('videoUrl').optional({ values: 'null' }).isURL().withMessage('URL de video inválida'),
  body('durationMinutes').optional({ values: 'null' }).isInt({ min: 0, max: 10000 }).withMessage('Duración inválida').toInt(),
  body('isPublished').optional().isBoolean().toBoolean(),
  position,
];

const MATERIAL_TYPES = ['pdf', 'video', 'link', 'file', 'other'];
const materialFields = (optional) => [
  title(optional),
  body('type').optional().isIn(MATERIAL_TYPES).withMessage(`Tipo inválido (${MATERIAL_TYPES.join(', ')})`),
  opt(body('url'), optional).isURL().withMessage('URL inválida'),
];

module.exports = {
  listUnits: [idParam('courseId')],
  createUnit: [idParam('courseId'), ...unitFields(false)],
  updateUnit: [idParam(), ...unitFields(true)],

  createLesson: [idParam('unitId'), ...lessonFields(false)],
  updateLesson: [
    idParam(),
    ...lessonFields(true),
    body('unitId').optional().isInt({ min: 1 }).withMessage('Unidad inválida').toInt(),
  ],

  createMaterial: [idParam('lessonId'), ...materialFields(false)],
  uploadMaterial: [
    idParam('lessonId'),
    body('title').optional().isString().trim().isLength({ min: 1, max: 200 }).withMessage('El título debe tener entre 1 y 200 caracteres'),
    body('type').optional().isIn(MATERIAL_TYPES).withMessage(`Tipo inválido (${MATERIAL_TYPES.join(', ')})`),
  ],
  updateMaterial: [idParam(), ...materialFields(true)],

  byId: [idParam()],
};
