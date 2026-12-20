const { Router } = require('express');
const { rateLimit } = require('express-rate-limit');
const ctrl = require('../controllers/auth.controller');
const v = require('../validators/auth.validator');
const validate = require('../middlewares/validate');
const { authenticate } = require('../middlewares/auth');
const { imageUpload, requireFile } = require('../middlewares/upload');

const router = Router();

// Frena ataques de fuerza bruta: 10 intentos FALLIDOS cada 15 minutos por IP
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: { message: 'Demasiados intentos. Inténtalo de nuevo en unos minutos.' } },
});

router.post('/register', authLimiter, validate(v.register), ctrl.register);
router.post('/login', authLimiter, validate(v.login), ctrl.login);

router.get('/me', authenticate, ctrl.me);
router.put('/me', authenticate, validate(v.updateMe), ctrl.updateMe);
router.put('/me/avatar', authenticate, imageUpload, requireFile, ctrl.uploadAvatar);
router.delete('/me/avatar', authenticate, ctrl.removeAvatar);
router.put('/change-password', authenticate, validate(v.changePassword), ctrl.changePassword);

module.exports = router;
