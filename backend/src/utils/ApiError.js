// Error con código HTTP. Lanzarlo en cualquier controlador: throw ApiError.notFound('...')
class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }

  static badRequest(msg = 'Solicitud inválida', details) { return new ApiError(400, msg, details); }
  static unauthorized(msg = 'No autenticado') { return new ApiError(401, msg); }
  static forbidden(msg = 'No tienes permiso para esta acción') { return new ApiError(403, msg); }
  static notFound(msg = 'Recurso no encontrado') { return new ApiError(404, msg); }
  static conflict(msg = 'Conflicto con el estado actual', details) { return new ApiError(409, msg, details); }
}

module.exports = ApiError;
