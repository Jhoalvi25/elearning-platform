const { User, Role } = require('../models');
const { verifyToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');

/**
 * Exige un token válido: "Authorization: Bearer <token>".
 * Deja el usuario en req.user (con su rol).
 */
const authenticate = async (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized('Token no proporcionado');

  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    throw ApiError.unauthorized(err.name === 'TokenExpiredError' ? 'Token expirado' : 'Token inválido');
  }

  // Se consulta la BD para reflejar cambios de rol o desactivaciones al instante
  const user = await User.findByPk(payload.sub, {
    include: [{ model: Role, as: 'role', attributes: ['id', 'name'] }],
  });
  if (!user) throw ApiError.unauthorized('El usuario ya no existe');
  if (!user.isActive) throw ApiError.forbidden('Tu cuenta está desactivada');

  req.user = user;
  next();
};

/**
 * Restringe la ruta a ciertos roles. Usar después de authenticate.
 *   router.get('/', authenticate, authorize('admin', 'teacher'), handler)
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) throw ApiError.unauthorized();
  if (!roles.includes(req.user.role.name)) throw ApiError.forbidden();
  next();
};


/**
 * Autenticación opcional: si llega un token lo valida y rellena req.user;
 * si no llega, continúa como visitante anónimo (útil para el catálogo).
 */
const optionalAuth = async (req, res, next) => {
  if (!req.headers.authorization) return next();
  return authenticate(req, res, next);
};

module.exports = { authenticate, authorize, optionalAuth };
