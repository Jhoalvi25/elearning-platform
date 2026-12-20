const { sequelize, Unit, Lesson, LessonMaterial, LessonProgress, Enrollment } = require('../models');
const ApiError = require('../utils/ApiError');
const { compact } = require('../utils/object');
const { loadUnit, loadLesson, assertCanManage, assertCanView } = require('../services/courseAccess');
const { recalcCourseProgress } = require('../services/progress.service');
const { nextPosition } = require('./unit.controller');
const storage = require('../services/storage');

// Quita los objetos anidados de unidad/curso usados para los permisos
const clean = (lesson) => {
  const { unit, ...data } = lesson.toJSON();
  return data;
};

// IDs de las clases del curso en orden de navegación (unidad → clase)
const orderedLessonIds = async (courseId, onlyPublished) => {
  const lessons = await Lesson.findAll({
    attributes: ['id'],
    where: onlyPublished ? { isPublished: true } : {},
    include: [{ model: Unit, as: 'unit', attributes: [], where: { courseId } }],
    order: [
      [{ model: Unit, as: 'unit' }, 'position', 'ASC'],
      [{ model: Unit, as: 'unit' }, 'id', 'ASC'],
      ['position', 'ASC'],
      ['id', 'ASC'],
    ],
  });
  return lessons.map((l) => l.id);
};

// POST /api/units/:unitId/lessons
const create = async (req, res) => {
  const unit = await loadUnit(req.params.unitId);
  assertCanManage(req.user, unit.course);

  const { title, content, videoUrl, durationMinutes, isPublished, position } = req.body;
  const lesson = await sequelize.transaction(async (transaction) => {
    const created = await Lesson.create(
      {
        unitId: unit.id,
        title,
        content,
        videoUrl,
        durationMinutes,
        isPublished,
        position: position ?? (await nextPosition(Lesson, { unitId: unit.id })),
      },
      { transaction }
    );
    if (created.isPublished) await recalcCourseProgress(unit.courseId, { transaction });
    return created;
  });

  res.status(201).json({ data: lesson });
};

// GET /api/lessons/:id — contenido completo + materiales + navegación anterior/siguiente
const getById = async (req, res) => {
  const lesson = await loadLesson(req.params.id);
  const { course } = lesson.unit;
  const access = await assertCanView(req.user, course);
  if (!lesson.isPublished && !access.canManage) throw ApiError.notFound('Clase no encontrada');

  const [materials, ids, progress] = await Promise.all([
    LessonMaterial.findAll({ where: { lessonId: lesson.id }, order: [['id', 'ASC']] }),
    orderedLessonIds(course.id, !access.canManage),
    access.isEnrolled ? LessonProgress.findOne({ where: { userId: req.user.id, lessonId: lesson.id } }) : null,
  ]);

  const i = ids.indexOf(lesson.id);
  res.json({
    data: {
      ...clean(lesson),
      unit: { id: lesson.unit.id, title: lesson.unit.title },
      course: { id: course.id, title: course.title, slug: course.slug },
      materials,
      navigation: { previousId: ids[i - 1] ?? null, nextId: ids[i + 1] ?? null },
      ...(access.isEnrolled && { completed: Boolean(progress?.completed) }),
    },
  });
};

// PUT /api/lessons/:id — permite moverla a otra unidad del mismo curso
const update = async (req, res) => {
  const lesson = await loadLesson(req.params.id);
  const { course } = lesson.unit;
  assertCanManage(req.user, course);

  const { title, content, videoUrl, durationMinutes, isPublished, position, unitId } = req.body;
  const changes = compact({ title, content, videoUrl, durationMinutes, isPublished, position });

  if (unitId && unitId !== lesson.unitId) {
    const target = await Unit.findByPk(unitId);
    if (!target || target.courseId !== course.id) throw ApiError.badRequest('La unidad destino no pertenece a este curso');
    changes.unitId = unitId;
  }

  const publishChanged = isPublished !== undefined && isPublished !== lesson.isPublished;
  await sequelize.transaction(async (transaction) => {
    await lesson.update(changes, { transaction });
    if (publishChanged) await recalcCourseProgress(course.id, { transaction });
  });

  res.json({ data: clean(lesson) });
};

// DELETE /api/lessons/:id
const remove = async (req, res) => {
  const lesson = await loadLesson(req.params.id);
  const { course } = lesson.unit;
  assertCanManage(req.user, course);

  await sequelize.transaction(async (transaction) => {
    await lesson.destroy({ transaction });
    await recalcCourseProgress(course.id, { transaction });
  });
  await storage.removePrefix('private', storage.paths.lessonPrefix(course.id, lesson.id));
  res.status(204).end();
};

// Marca / desmarca una clase como completada por el estudiante
const setCompleted = (completed) => async (req, res) => {
  const lesson = await loadLesson(req.params.id);
  const { course } = lesson.unit;
  const access = await assertCanView(req.user, course);
  if (!access.isEnrolled) throw ApiError.forbidden('Solo los estudiantes inscritos registran progreso');
  if (!lesson.isPublished) throw ApiError.notFound('Clase no encontrada');

  await sequelize.transaction(async (transaction) => {
    const [row] = await LessonProgress.findOrCreate({
      where: { userId: req.user.id, lessonId: lesson.id },
      defaults: { completed, completedAt: completed ? new Date() : null },
      transaction,
    });
    await row.update({ completed, completedAt: completed ? row.completedAt || new Date() : null }, { transaction });
    await recalcCourseProgress(course.id, { userId: req.user.id, transaction });
  });

  const enrollment = await Enrollment.findOne({ where: { userId: req.user.id, courseId: course.id } });
  res.json({
    data: {
      lessonId: lesson.id,
      completed,
      course: { id: course.id, progress: Number(enrollment.progress), status: enrollment.status },
    },
  });
};

module.exports = {
  create,
  getById,
  update,
  remove,
  complete: setCompleted(true),
  uncomplete: setCompleted(false),
};
