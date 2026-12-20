const { body } = require('express-validator');
const { idParam } = require('./common');

const fields = (optional) => [
  (optional ? body('name').optional() : body('name'))
    .isString().trim().isLength({ min: 2, max: 100 }).withMessage('El nombre debe tener entre 2 y 100 caracteres'),
  body('description').optional({ values: 'null' }).isString().isLength({ max: 2000 }),
];

module.exports = {
  create: fields(false),
  update: [idParam(), ...fields(true)],
  byId: [idParam()],
};
