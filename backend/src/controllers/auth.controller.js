const { User, Role } = require('../models');
const { signToken } = require('../utils/jwt');
const ApiError = require('../utils/ApiError');
const storage = require('../services/storage');

const withRole = { model: Role, as: 'role', attributes: ['id', 'name'] };

const authResponse = (user) => ({ data: { token: signToken(user), user } });

// POST /api/auth/register — registro público, siempre como estudiante
const register = async (req, res) => {
  const { firstName, lastName, email, password } = req.body;

  const exists = await User.findOne({ where: { email } });
  if (exists) throw ApiError.conflict('Ya existe una cuenta con ese email');

  const studentRole = await Role.findOne({ where: { name: 'student' } });
  const created = await User.create({ firstName, lastName, email, password, roleId: studentRole.id });

  const user = await User.findByPk(created.id, { include: [withRole] });
  res.status(201).json(authResponse(user));
};

// POST /api/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.scope('withPassword').findOne({ where: { email }, include: [withRole] });
  // Mismo mensaje en ambos casos para no revelar qué emails existen
  if (!user || !(await user.validPassword(password))) {
    throw ApiError.unauthorized('Email o contraseña incorrectos');
  }
  if (!user.isActive) throw ApiError.forbidden('Tu cuenta está desactivada');

  await user.update({ lastLoginAt: new Date() });
  res.json(authResponse(user));
};

// GET /api/auth/me
const me = async (req, res) => {
  res.json({ data: req.user });
};

// PUT /api/auth/me — el usuario edita su propio perfil (no su rol ni su email)
const updateMe = async (req, res) => {
  const { firstName, lastName, avatarUrl, bio } = req.body;
  const changes = Object.fromEntries(
    Object.entries({ firstName, lastName, avatarUrl, bio }).filter(([, value]) => value !== undefined)
  );
  await req.user.update(changes);
  res.json({ data: req.user });
};

// PUT /api/auth/change-password
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.scope('withPassword').findByPk(req.user.id);
  if (!(await user.validPassword(currentPassword))) {
    throw ApiError.badRequest('La contraseña actual no es correcta');
  }

  await user.update({ password: newPassword });
  res.json({ data: { message: 'Contraseña actualizada correctamente' } });
};

// PUT /api/auth/me/avatar — sube una imagen (multipart: file) y reemplaza la anterior
const uploadAvatar = async (req, res) => {
  const previous = storage.publicPathFromUrl(req.user.avatarUrl);
  const file = await storage.uploadFile('public', storage.paths.avatar(req.user.id, req.file), req.file);
  try {
    await req.user.update({ avatarUrl: file.publicUrl });
  } catch (err) {
    await storage.removeFiles('public', [file.storagePath]);
    throw err;
  }
  await storage.removeFiles('public', [previous]);
  res.json({ data: req.user });
};

// DELETE /api/auth/me/avatar
const removeAvatar = async (req, res) => {
  const previous = storage.publicPathFromUrl(req.user.avatarUrl);
  await req.user.update({ avatarUrl: null });
  await storage.removeFiles('public', [previous]);
  res.json({ data: req.user });
};

module.exports = { register, login, me, updateMe, changePassword, uploadAvatar, removeAvatar };
