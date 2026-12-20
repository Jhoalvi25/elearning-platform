const { Op } = require('sequelize');
const { sequelize, Course, Category, User, Role, Unit, Lesson, Enrollment } = require('../models');
const ApiError = require('../utils/ApiError');
const { compact } = require('../utils/object');
const { uniqueSlug } = require('../utils/slugify');
const storage = require('../services/storage');
const { getPagination, paginated } = require('../utils/pagination');
const { isAdmin, resolveAccess, assertCanManage, loadCourse } = require('../services/courseAccess');

const TEACHER_ATTRS = ['id', 'firstName', 'lastName', 'avatarUrl'];

const baseIncludes = [
  { model: User, as: 'teacher', attributes: TEACHER_ATTRS },
  { model: Category, as: 'category', attributes: ['id', 'name'] },
];

const studentsCount = [
  sequelize.literal(
    `(SELECT COUNT(*)::int FROM enrollments e WHERE e.course_id = "Course"."id" AND e.status <> 'dropped')`
  ),
  'studentsCount',
];

const SORTS = {
  newest: [['createdAt', 'DESC']],
  oldest: [['createdAt', 'ASC']],
  title: [['title', 'ASC']],
};

const assertCategoryExists = async (categoryId) => {
  if (categoryId && !(await Category.findByPk(categoryId))) throw ApiError.badRequest('La categoría no existe');
};

const assertIsTeacher = async (userId) => {
  const user = await User.findByPk(userId, { include: [{ model: Role, as: 'role' }] });
  if (!user || user.role.name !== 'teacher') throw ApiError.badRequest('teacherId debe ser un docente existente');
  if (!user.isActive) throw ApiError.badRequest('El docente está desactivado');
};

// GET /api/courses — catálogo público (solo publicados; el admin puede filtrar por estado)
const list = async (req, res) => {
  const { search, categoryId, teacherId, status, sort = 'newest' } = req.query;
  const pagination = getPagination(req.query, { defaultLimit: 12 });

  const where = { status: isAdmin(req.user) && status ? status : 'published' };
  if (categoryId) where.categoryId = categoryId;
  if (teacherId) where.teacherId = teacherId;
  if (search) {
    where[Op.or] = [{ title: { [Op.iLike]: `%${search}%` } }, { description: { [Op.iLike]: `%${search}%` } }];
  }

  const result = await Course.findAndCountAll({
    where,
    attributes: { include: [studentsCount] },
    include: baseIncludes,
    order: SORTS[sort],
    limit: pagination.limit,
    offset: pagination.offset,
    distinct: true,
  });

  res.json(paginated(result, pagination));
};

// GET /api/courses/mine — docente: los que imparte; estudiante: en los que está inscrito; admin: todos
const mine = async (req, res) => {
  const role = req.user.role.name;

  if (role === 'student') {
    const enrollments = await Enrollment.findAll({
      where: { userId: req.user.id, status: { [Op.ne]: 'dropped' } },
      include: [{ model: Course, as: 'course', include: baseIncludes }],
      order: [['enrolledAt', 'DESC']],
    });
    const data = enrollments.map((e) => ({
      ...e.course.toJSON(),
      enrollment: { status: e.status, progress: Number(e.progress), enrolledAt: e.enrolledAt, completedAt: e.completedAt },
    }));
    return res.json({ data });
  }

  const courses = await Course.findAll({
    where: role === 'teacher' ? { teacherId: req.user.id } : {},
    attributes: { include: [studentsCount] },
    include: baseIncludes,
    order: [['updatedAt', 'DESC']],
  });
  return res.json({ data: courses });
};

// GET /api/courses/:idOrSlug — ficha del curso con su temario (sin el contenido de las clases)
const detail = async (req, res) => {
  const { idOrSlug } = req.params;
  const where = /^\d+$/.test(idOrSlug) ? { id: Number(idOrSlug) } : { slug: idOrSlug };

  const course = await Course.findOne({ where, attributes: { include: [studentsCount] }, include: baseIncludes });
  if (!course) throw ApiError.notFound('Curso no encontrado');

  const access = await resolveAccess(req.user, course);
  if (course.status === 'draft' && !access.canManage) throw ApiError.notFound('Curso no encontrado');

  // Temario: los visitantes y alumnos solo ven las clases publicadas
  const units = await Unit.findAll({
    where: { courseId: course.id },
    attributes: ['id', 'title', 'description', 'position'],
    include: [
      {
        model: Lesson,
        as: 'lessons',
        required: false,
        where: access.canManage ? undefined : { isPublished: true },
        attributes: ['id', 'title', 'durationMinutes', 'position', 'isPublished'],
      },
    ],
    order: [
      ['position', 'ASC'],
      ['id', 'ASC'],
      [{ model: Lesson, as: 'lessons' }, 'position', 'ASC'],
      [{ model: Lesson, as: 'lessons' }, 'id', 'ASC'],
    ],
  });

  res.json({
    data: {
      ...course.toJSON(),
      units,
      access: {
        canManage: access.canManage,
        isEnrolled: access.isEnrolled,
        enrollment: access.enrollment && {
          status: access.enrollment.status,
          progress: Number(access.enrollment.progress),
          enrolledAt: access.enrollment.enrolledAt,
        },
      },
    },
  });
};

// POST /api/courses — docente (para sí mismo) o admin (puede asignar teacherId)
const create = async (req, res) => {
  const { title, description, thumbnailUrl, categoryId, status, startDate, endDate } = req.body;

  let teacherId = req.user.id;
  if (isAdmin(req.user)) {
    if (!req.body.teacherId) throw ApiError.badRequest('Como admin debes indicar teacherId');
    await assertIsTeacher(req.body.teacherId);
    teacherId = req.body.teacherId;
  }
  await assertCategoryExists(categoryId);

  const course = await Course.create({
    title,
    slug: await uniqueSlug(Course, title),
    description,
    thumbnailUrl,
    categoryId,
    status,
    startDate,
    endDate,
    teacherId,
  });

  const created = await Course.findByPk(course.id, { include: baseIncludes });
  res.status(201).json({ data: created });
};

// PUT /api/courses/:id
const update = async (req, res) => {
  const course = await loadCourse(req.params.id);
  assertCanManage(req.user, course);

  const { title, description, thumbnailUrl, categoryId, status, startDate, endDate, teacherId } = req.body;
  const changes = compact({ title, description, thumbnailUrl, categoryId, status, startDate, endDate });

  if (teacherId !== undefined && teacherId !== course.teacherId) {
    if (!isAdmin(req.user)) throw ApiError.forbidden('Solo un administrador puede cambiar el docente');
    await assertIsTeacher(teacherId);
    changes.teacherId = teacherId;
  }
  if (categoryId) await assertCategoryExists(categoryId);
  if (title && title !== course.title) changes.slug = await uniqueSlug(Course, title, course.id);

  const start = changes.startDate !== undefined ? changes.startDate : course.startDate;
  const end = changes.endDate !== undefined ? changes.endDate : course.endDate;
  if (start && end && end < start) throw ApiError.badRequest('La fecha de fin debe ser posterior a la de inicio');

  await course.update(changes);
  res.json({ data: await Course.findByPk(course.id, { include: baseIncludes }) });
};

// DELETE /api/courses/:id — el docente no puede borrar un curso con alumnos (debe archivarlo)
const remove = async (req, res) => {
  const course = await loadCourse(req.params.id);
  assertCanManage(req.user, course);

  if (!isAdmin(req.user)) {
    const students = await Enrollment.count({ where: { courseId: course.id, status: { [Op.ne]: 'dropped' } } });
    if (students > 0) {
      throw ApiError.conflict(`El curso tiene ${students} estudiante(s) inscrito(s). Archívalo en lugar de eliminarlo.`);
    }
  }

  await course.destroy();
  // Borra todos los archivos del curso (portada, materiales, entregas)
  await Promise.all([
    storage.removePrefix('public', storage.paths.coursePrefix(course.id)),
    storage.removePrefix('private', storage.paths.coursePrefix(course.id)),
  ]);
  res.status(204).end();
};

// PUT /api/courses/:id/thumbnail — sube la portada del curso (multipart: file)
const uploadThumbnail = async (req, res) => {
  const course = await loadCourse(req.params.id);
  assertCanManage(req.user, course);

  const previous = storage.publicPathFromUrl(course.thumbnailUrl);
  const file = await storage.uploadFile('public', storage.paths.courseThumbnail(course.id, req.file), req.file);
  try {
    await course.update({ thumbnailUrl: file.publicUrl });
  } catch (err) {
    await storage.removeFiles('public', [file.storagePath]);
    throw err;
  }
  await storage.removeFiles('public', [previous]);
  res.json({ data: await Course.findByPk(course.id, { include: baseIncludes }) });
};

module.exports = { list, mine, detail, create, update, remove, uploadThumbnail };
