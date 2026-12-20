const { Op } = require('sequelize');
const { sequelize, Forum, ForumThread } = require('../models');
const ApiError = require('../utils/ApiError');
const { compact } = require('../utils/object');
const { getPagination, paginated } = require('../utils/pagination');
const { loadCourse, loadForum, assertCanManage, assertCanView } = require('../services/courseAccess');
const { authorInclude, canWrite } = require('../services/forumRules');

const clean = (forum) => {
  const { course, ...data } = forum.toJSON();
  return data;
};

// GET /api/courses/:courseId/forums — con número de hilos, mensajes y última actividad
const list = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  await assertCanView(req.user, course);

  const forums = await Forum.findAll({
    where: { courseId: course.id },
    attributes: {
      include: [
        [sequelize.literal('(SELECT COUNT(*)::int FROM forum_threads t WHERE t.forum_id = "Forum"."id")'), 'threadsCount'],
        [
          sequelize.literal(
            `(SELECT COUNT(*)::int FROM forum_posts p JOIN forum_threads t ON t.id = p.thread_id
              WHERE t.forum_id = "Forum"."id" AND NOT p.is_deleted)`
          ),
          'postsCount',
        ],
        [sequelize.literal('(SELECT MAX(t.last_activity_at) FROM forum_threads t WHERE t.forum_id = "Forum"."id")'), 'lastActivityAt'],
      ],
    },
    order: [['createdAt', 'ASC']],
  });
  res.json({ data: forums });
};

// POST /api/courses/:courseId/forums
const create = async (req, res) => {
  const course = await loadCourse(req.params.courseId);
  assertCanManage(req.user, course);

  const { title, description, isLocked } = req.body;
  const forum = await Forum.create(compact({ courseId: course.id, title, description, isLocked }));
  res.status(201).json({ data: forum });
};

// PUT /api/forums/:id — incluye abrir/cerrar el foro (isLocked)
const update = async (req, res) => {
  const forum = await loadForum(req.params.id);
  assertCanManage(req.user, forum.course);

  const { title, description, isLocked } = req.body;
  await forum.update(compact({ title, description, isLocked }));
  res.json({ data: clean(forum) });
};

// DELETE /api/forums/:id — borra también sus hilos y mensajes
const remove = async (req, res) => {
  const forum = await loadForum(req.params.id);
  assertCanManage(req.user, forum.course);
  await forum.destroy();
  res.status(204).end();
};

// GET /api/forums/:id/threads?search=&page= — fijados primero, luego por actividad reciente
const listThreads = async (req, res) => {
  const forum = await loadForum(req.params.id);
  const access = await assertCanView(req.user, forum.course);
  const pagination = getPagination(req.query, { defaultLimit: 20 });

  const where = { forumId: forum.id };
  if (req.query.search) {
    where[Op.or] = [
      { title: { [Op.iLike]: `%${req.query.search}%` } },
      { content: { [Op.iLike]: `%${req.query.search}%` } },
    ];
  }

  const result = await ForumThread.findAndCountAll({
    where,
    attributes: {
      include: [
        [
          sequelize.literal(
            '(SELECT COUNT(*)::int FROM forum_posts p WHERE p.thread_id = "ForumThread"."id" AND NOT p.is_deleted)'
          ),
          'repliesCount',
        ],
      ],
    },
    include: [authorInclude],
    order: [['isPinned', 'DESC'], ['lastActivityAt', 'DESC']],
    limit: pagination.limit,
    offset: pagination.offset,
    distinct: true,
  });

  res.json({
    ...paginated(result, pagination),
    forum: { ...clean(forum), canCreateThread: canWrite(access, forum) },
  });
};

// POST /api/forums/:id/threads
const createThread = async (req, res) => {
  const forum = await loadForum(req.params.id);
  const access = await assertCanView(req.user, forum.course);
  if (!canWrite(access, forum)) throw ApiError.forbidden('El foro está cerrado');

  const { title, content } = req.body;
  const thread = await ForumThread.create({ forumId: forum.id, authorId: req.user.id, title, content });
  res.status(201).json({ data: await ForumThread.findByPk(thread.id, { include: [authorInclude] }) });
};

module.exports = { list, create, update, remove, listThreads, createThread };
