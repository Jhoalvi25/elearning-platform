const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

// En Express 5 req.query es un getter que se recalcula en cada acceso, por lo que
// los saneadores (toInt, toBoolean...) se perderían. Lo fijamos como objeto normal.
const freezeQuery = (req, res, next) => {
  Object.defineProperty(req, 'query', {
    value: { ...req.query },
    writable: true,
    configurable: true,
    enumerable: true,
  });
  next();
};

// Ejecuta las reglas de express-validator y responde 400 con los errores
const validate = (rules) => [
  freezeQuery,
  ...rules,
  (req, res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
    throw ApiError.badRequest('Datos inválidos', details);
  },
];

module.exports = validate;
