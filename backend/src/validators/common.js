const { body, param } = require('express-validator');

const ROLES = ['admin', 'teacher', 'student'];

// Mínimo 8 caracteres, al menos una letra y un número
const passwordRule = (field = 'password') =>
  body(field)
    .isString().withMessage('La contraseña es obligatoria')
    .isLength({ min: 8 }).withMessage('La contraseña debe tener al menos 8 caracteres')
    .matches(/[A-Za-z]/).withMessage('La contraseña debe contener al menos una letra')
    .matches(/\d/).withMessage('La contraseña debe contener al menos un número');

const nameRule = (field, label, { optional = false } = {}) => {
  const chain = body(field);
  return (optional ? chain.optional() : chain)
    .isString().withMessage(`${label} es obligatorio`)
    .trim()
    .isLength({ min: 1, max: 80 }).withMessage(`${label} debe tener entre 1 y 80 caracteres`);
};

const emailRule = ({ optional = false } = {}) => {
  const chain = body('email');
  return (optional ? chain.optional() : chain)
    .isEmail().withMessage('Email inválido')
    .normalizeEmail({ gmail_remove_dots: false });
};

const idParam = (name = 'id') => param(name).isInt({ min: 1 }).withMessage('ID inválido').toInt();

module.exports = { ROLES, passwordRule, nameRule, emailRule, idParam };
