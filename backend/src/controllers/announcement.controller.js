const { Op } = require('sequelize');
const { Announcement, Course, Enrollment } = require('../models');
const { compact } = require('../utils/object');
const { getPagination, paginated } = require('../utils/pagination');
const { loadCourse, loadAnnouncement, assertCanManage, assertCanView } = require('../services/courseAccess');
const { authorInclude } = require('../services/forumRules');

const courseInclude = { model: Course, as: 'course', attributes: ['id', 'title', 'slug'] };

const findFull = (id) => Announcement.findByPk(id, { include: [authorInclude, courseInclude] });

// GET /api/courses/:courseId/announcements
const list = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  await assertCanView(req.user, course);
  const pagination = getPagination(req.query, { defaultLimit: 20 });

  const result = await Announcement.findAndCountAll({
    where: { courseId: course.id },
    include: [authorInclude],
    order: [['createdAt', 'DESC']],
    limit: pagination.limit,
    offset: pagination.offset,
    distinct: true,
  });
  res.json(paginated(result, pagination));
};

// GET /api/announcements/feed — últimos anuncios de todos mis cursos (para el panel de inicio)
const feed = async (req, res) => {
  const limit = Number(req.query.limit) || 10;
  const role = req.user.role.name;

  let courseWhere = {};
  if (role === 'teacher') {
    courseWhere = { teacherId: req.user.id };
  } else if (role === 'student') {
    const enrollments = await Enrollment.findAll({
      where: { userId: req.user.id, status: { [Op.ne]: 'dropped' } },
      attributes: ['courseId'],
    });
    courseWhere = { id: enrollments.map((e) => e.courseId), status: { [Op.ne]: 'draft' } };
  }

  const announcements = await Announcement.findAll({
    include: [authorInclude, { ...courseInclude, where: courseWhere, required: true }],
    order: [['createdAt', 'DESC']],
    limit,
  });
  res.json({ data: announcements });
};

// POST /api/courses/:courseId/announcements
const create = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  assertCanManage(req.user, course);

  const { title, content } = req.body;
  const announcement = await Announcement.create({ courseId: course.id, authorId: req.user.id, title, content });
  res.status(201).json({ data: await findFull(announcement.id) });
};

// PUT /api/announcements/:id
const update = async (req, res) => {
  const announcement = await loadAnnouncement(req.params.id);
  assertCanManage(req.user, announcement.course);

  const { title, content } = req.body;
  await announcement.update(compact({ title, content }));
  res.json({ data: await findFull(announcement.id) });
};

// DELETE /api/announcements/:id
const remove = async (req, res) => {
  const announcement = await loadAnnouncement(req.params.id);
  assertCanManage(req.user, announcement.course);
  await announcement.destroy();
  res.status(204).end();
};

module.exports = { list, feed, create, update, remove };
