const { Unit, Lesson, LessonProgress, sequelize } = require('../models');
const { compact } = require('../utils/object');
const { loadCourse, loadUnit, assertCanManage, assertCanView } = require('../services/courseAccess');
const { recalcCourseProgress } = require('../services/progress.service');
const storage = require('../services/storage');

const nextPosition = async (Model, where) => ((await Model.max('position', { where })) ?? 0) + 1;

// GET /api/courses/:courseId/units — temario completo para alumnos inscritos y docentes
const list = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  const access = await assertCanView(req.user, course);

  const units = await Unit.findAll({
    where: { courseId: course.id },
    include: [
      {
        model: Lesson,
        as: 'lessons',
        required: false,
        where: access.canManage ? undefined : { isPublished: true },
        attributes: { exclude: ['content'] },
      },
    ],
    order: [
      ['position', 'ASC'],
      ['id', 'ASC'],
      [{ model: Lesson, as: 'lessons' }, 'position', 'ASC'],
      [{ model: Lesson, as: 'lessons' }, 'id', 'ASC'],
    ],
  });

  // Para el estudiante, marca qué clases ya completó
  let completed = new Set();
  if (access.isEnrolled) {
    const lessonIds = units.flatMap((u) => u.lessons.map((l) => l.id));
    const rows = await LessonProgress.findAll({
      where: { userId: req.user.id, lessonId: lessonIds, completed: true },
      attributes: ['lessonId'],
    });
    completed = new Set(rows.map((r) => r.lessonId));
  }

  const data = units.map((u) => ({
    ...u.toJSON(),
    lessons: u.lessons.map((l) => ({ ...l.toJSON(), ...(access.isEnrolled && { completed: completed.has(l.id) }) })),
  }));

  res.json({ data });
};

// POST /api/courses/:courseId/units
const create = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  assertCanManage(req.user, course);

  const { title, description, position } = req.body;
  const unit = await Unit.create({
    courseId: course.id,
    title,
    description,
    position: position ?? (await nextPosition(Unit, { courseId: course.id })),
  });
  res.status(201).json({ data: unit });
};

// PUT /api/units/:id
const update = async (req, res) => {
  const unit = await loadUnit(req.params.id);
  assertCanManage(req.user, unit.course);

  const { title, description, position } = req.body;
  await unit.update(compact({ title, description, position }));
  const { course, ...data } = unit.toJSON();
  res.json({ data });
};

// DELETE /api/units/:id — borra también sus clases (CASCADE) y recalcula el progreso
const remove = async (req, res) => {
  const unit = await loadUnit(req.params.id);
  assertCanManage(req.user, unit.course);

  const lessonIds = (await Lesson.findAll({ where: { unitId: unit.id }, attributes: ['id'] })).map((l) => l.id);
  await sequelize.transaction(async (transaction) => {
    await unit.destroy({ transaction });
    await recalcCourseProgress(unit.courseId, { transaction });
  });
  await Promise.all(lessonIds.map((id) => storage.removePrefix('private', storage.paths.lessonPrefix(unit.courseId, id))));
  res.status(204).end();
};

module.exports = { list, create, update, remove, nextPosition };
