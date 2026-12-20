const { body } = require('express-validator');
const { passwordRule, nameRule, emailRule } = require('./common');

const register = [
  nameRule('firstName', 'El nombre'),
  nameRule('lastName', 'El apellido'),
  emailRule(),
  passwordRule(),
];

const login = [
  body('email').isEmail().withMessage('Email inválido').normalizeEmail({ gmail_remove_dots: false }),
  body('password').notEmpty().withMessage('La contraseña es obligatoria'),
];

const updateMe = [
  nameRule('firstName', 'El nombre', { optional: true }),
  nameRule('lastName', 'El apellido', { optional: true }),
  body('avatarUrl').optional({ values: 'null' }).isURL().withMessage('URL de avatar inválida'),
  body('bio').optional({ values: 'null' }).isString().isLength({ max: 2000 }),
];

const changePassword = [
  body('currentPassword').notEmpty().withMessage('La contraseña actual es obligatoria'),
  passwordRule('newPassword'),
];

module.exports = { register, login, updateMe, changePassword };
