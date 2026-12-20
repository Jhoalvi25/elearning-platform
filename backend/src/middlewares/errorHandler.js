const { MulterError } = require('multer');
const { ValidationError, UniqueConstraintError, ForeignKeyConstraintError } = require('sequelize');
const ApiError = require('../utils/ApiError');
const { nodeEnv } = require('../config/env');

const notFound = (req, res, next) => {
  next(ApiError.notFound(`Ruta no encontrada: ${req.method} ${req.originalUrl}`));
};

// Convierte cualquier error en una respuesta JSON uniforme
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let error = err;

  if (err instanceof UniqueConstraintError) {
    error = new ApiError(409, 'El registro ya existe', err.errors.map((e) => ({ field: e.path, message: e.message })));
  } else if (err instanceof ValidationError) {
    error = ApiError.badRequest('Datos inválidos', err.errors.map((e) => ({ field: e.path, message: e.message })));
  } else if (err instanceof ForeignKeyConstraintError) {
    error = new ApiError(409, 'Operación no permitida: hay registros relacionados');
  } else if (err instanceof MulterError) {
    const { limits } = require('./upload');
    error =
      err.code === 'LIMIT_FILE_SIZE'
        ? new ApiError(413, `El archivo es demasiado grande (imágenes: ${limits.image}, archivos: ${limits.file})`)
        : ApiError.badRequest(err.code === 'LIMIT_UNEXPECTED_FILE' ? 'Envía el archivo en el campo "file"' : err.message);
  } else if (err.type === 'entity.parse.failed') {
    error = ApiError.badRequest('JSON mal formado');
  } else if (!(err instanceof ApiError) && err.status >= 400 && err.status < 500) {
    // Errores HTTP de Express/librerías (p.ej. 404 de archivos estáticos)
    error = new ApiError(err.status, err.status === 404 ? 'Archivo no encontrado' : err.message);
  } else if (!(err instanceof ApiError)) {
    console.error(err);
    error = new ApiError(500, 'Error interno del servidor');
  }

  res.status(error.statusCode).json({
    error: {
      message: error.message,
      ...(error.details && { details: error.details }),
      ...(nodeEnv === 'development' && error.statusCode === 500 && { stack: err.stack }),
    },
  });
};

module.exports = { notFound, errorHandler };
