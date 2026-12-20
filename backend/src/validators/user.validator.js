const { body, query } = require('express-validator');
const { ROLES, passwordRule, nameRule, emailRule, idParam } = require('./common');

const list = [
  query('role').optional().isIn(ROLES).withMessage(`Rol inválido (${ROLES.join(', ')})`),
  query('isActive').optional().isBoolean().toBoolean(),
  query('search').optional().isString().trim(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

const create = [
  nameRule('firstName', 'El nombre'),
  nameRule('lastName', 'El apellido'),
  emailRule(),
  passwordRule(),
  body('role').isIn(ROLES).withMessage(`Rol inválido (${ROLES.join(', ')})`),
];

const update = [
  idParam(),
  nameRule('firstName', 'El nombre', { optional: true }),
  nameRule('lastName', 'El apellido', { optional: true }),
  emailRule({ optional: true }),
  passwordRule().optional(),
  body('role').optional().isIn(ROLES).withMessage(`Rol inválido (${ROLES.join(', ')})`),
  body('isActive').optional().isBoolean().toBoolean(),
  body('avatarUrl').optional({ values: 'null' }).isURL().withMessage('URL de avatar inválida'),
  body('bio').optional({ values: 'null' }).isString().isLength({ max: 2000 }),
];

const setStatus = [idParam(), body('isActive').isBoolean().withMessage('isActive debe ser booleano').toBoolean()];

const byId = [idParam()];

module.exports = { list, create, update, setStatus, byId };
