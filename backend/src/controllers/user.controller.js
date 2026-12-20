const { Op } = require('sequelize');
const { sequelize, User, Role, Submission, Course } = require('../models');
const storage = require('../services/storage');
const ApiError = require('../utils/ApiError');
const { getPagination, paginated } = require('../utils/pagination');

const withRole = { model: Role, as: 'role', attributes: ['id', 'name'] };

// Cursos que imparte y cursos en los que está inscrito (para la tabla de administración)
const countAttributes = [
  [sequelize.literal('(SELECT COUNT(*)::int FROM courses c WHERE c.teacher_id = "User"."id")'), 'coursesCount'],
  [
    sequelize.literal(`(SELECT COUNT(*)::int FROM enrollments e WHERE e.user_id = "User"."id" AND e.status <> 'dropped')`),
    'enrollmentsCount',
  ],
];

// Un docente con cursos no puede dejar de serlo ni borrarse: sus cursos quedarían huérfanos
const assertNoCourses = async (user, action) => {
  const courses = await Course.count({ where: { teacherId: user.id } });
  if (courses > 0) {
    throw ApiError.conflict(
      `${user.firstName} imparte ${courses} curso(s). Asígnalos a otro docente antes de ${action}.`
    );
  }
};

const findRoleId = async (name) => {
  const role = await Role.findOne({ where: { name } });
  if (!role) throw ApiError.badRequest(`El rol "${name}" no existe`);
  return role.id;
};

const findUserOr404 = async (id) => {
  const user = await User.findByPk(id, { include: [withRole] });
  if (!user) throw ApiError.notFound('Usuario no encontrado');
  return user;
};

// GET /api/users?role=&search=&isActive=&page=&limit=
const list = async (req, res) => {
  const { role, search, isActive } = req.query;
  const pagination = getPagination(req.query);

  const where = {};
  if (typeof isActive === 'boolean') where.isActive = isActive;
  if (search) {
    const term = `%${search}%`;
    where[Op.or] = [
      { firstName: { [Op.iLike]: term } },
      { lastName: { [Op.iLike]: term } },
      { email: { [Op.iLike]: term } },
    ];
  }

  const result = await User.findAndCountAll({
    where,
    attributes: { include: countAttributes },
    include: [{ ...withRole, ...(role && { where: { name: role } }) }],
    order: [['createdAt', 'DESC']],
    limit: pagination.limit,
    offset: pagination.offset,
  });

  res.json(paginated(result, pagination));
};

// GET /api/users/:id
const getById = async (req, res) => {
  res.json({ data: await findUserOr404(req.params.id) });
};

// POST /api/users — el admin crea usuarios con cualquier rol
const create = async (req, res) => {
  const { firstName, lastName, email, password, role } = req.body;

  if (await User.findOne({ where: { email } })) {
    throw ApiError.conflict('Ya existe una cuenta con ese email');
  }

  const roleId = await findRoleId(role);
  const user = await User.create({ firstName, lastName, email, password, roleId });
  res.status(201).json({ data: await findUserOr404(user.id) });
};

// PUT /api/users/:id
const update = async (req, res) => {
  const user = await findUserOr404(req.params.id);
  const isSelf = user.id === req.user.id;
  const { firstName, lastName, email, password, role, isActive, avatarUrl, bio } = req.body;

  if (isSelf && role && role !== 'admin') throw ApiError.badRequest('No puedes quitarte el rol de administrador');
  if (isSelf && isActive === false) throw ApiError.badRequest('No puedes desactivar tu propia cuenta');

  if (email && email !== user.email && (await User.findOne({ where: { email } }))) {
    throw ApiError.conflict('Ya existe una cuenta con ese email');
  }

  if (role && role !== user.role.name && user.role.name === 'teacher') await assertNoCourses(user, 'cambiarle el rol');

  const changes = { firstName, lastName, email, password, isActive, avatarUrl, bio };
  if (role) changes.roleId = await findRoleId(role);
  // Ignora los campos no enviados
  Object.keys(changes).forEach((k) => changes[k] === undefined && delete changes[k]);

  await user.update(changes);
  res.json({ data: await findUserOr404(user.id) });
};

// PATCH /api/users/:id/status — activar / desactivar
const setStatus = async (req, res) => {
  const user = await findUserOr404(req.params.id);
  if (user.id === req.user.id) throw ApiError.badRequest('No puedes cambiar el estado de tu propia cuenta');

  await user.update({ isActive: req.body.isActive });
  res.json({ data: user });
};

// DELETE /api/users/:id
const remove = async (req, res) => {
  const user = await findUserOr404(req.params.id);
  if (user.id === req.user.id) throw ApiError.badRequest('No puedes eliminar tu propia cuenta');
  await assertNoCourses(user, 'eliminarlo');

  const files = await Submission.findAll({
    where: { studentId: user.id, storagePath: { [Op.ne]: null } },
    attributes: ['storagePath'],
  });

  // Si es docente con cursos, la FK RESTRICT lo impide → 409 (manejado en errorHandler)
  await user.destroy();
  await Promise.all([
    storage.removePrefix('public', storage.paths.avatarPrefix(user.id)),
    storage.removeFiles('private', files.map((f) => f.storagePath)),
  ]);
  res.status(204).end();
};

module.exports = { list, getById, create, update, setStatus, remove };
