const { body, query, param } = require('express-validator');
const { idParam } = require('./common');

const STATUSES = ['draft', 'published', 'archived'];

const fields = (optional) => {
  const opt = (chain) => (optional ? chain.optional() : chain);
  return [
    opt(body('title'))
      .isString().trim().isLength({ min: 3, max: 200 }).withMessage('El título debe tener entre 3 y 200 caracteres'),
    body('description').optional({ values: 'null' }).isString().isLength({ max: 10000 }),
    body('thumbnailUrl').optional({ values: 'null' }).isURL().withMessage('URL de imagen inválida'),
    body('categoryId').optional({ values: 'null' }).isInt({ min: 1 }).withMessage('Categoría inválida').toInt(),
    body('teacherId').optional().isInt({ min: 1 }).withMessage('Docente inválido').toInt(),
    body('status').optional().isIn(STATUSES).withMessage(`Estado inválido (${STATUSES.join(', ')})`),
    body('startDate').optional({ values: 'null' }).isISO8601({ strict: true }).withMessage('Fecha de inicio inválida (YYYY-MM-DD)'),
    body('endDate')
      .optional({ values: 'null' })
      .isISO8601({ strict: true }).withMessage('Fecha de fin inválida (YYYY-MM-DD)')
      .custom((end, { req }) => {
        if (req.body.startDate && end < req.body.startDate) throw new Error('La fecha de fin debe ser posterior a la de inicio');
        return true;
      }),
  ];
};

const list = [
  query('search').optional().isString().trim(),
  query('categoryId').optional().isInt({ min: 1 }).toInt(),
  query('teacherId').optional().isInt({ min: 1 }).toInt(),
  query('status').optional().isIn(STATUSES),
  query('sort').optional().isIn(['newest', 'oldest', 'title']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const detail = [param('idOrSlug').isString().trim().isLength({ min: 1, max: 220 })];

module.exports = {
  STATUSES,
  list,
  detail,
  create: fields(false),
  update: [idParam(), ...fields(true)],
  byId: [idParam()],
};
