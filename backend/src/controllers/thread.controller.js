const { Op } = require('sequelize');
const { sequelize, ForumThread, ForumPost } = require('../models');
const ApiError = require('../utils/ApiError');
const { compact } = require('../utils/object');
const { loadThread, assertCanManage, assertCanView } = require('../services/courseAccess');
const { authorInclude, canWrite, canEdit, canDelete } = require('../services/forumRules');
const { createViewTracker } = require('../utils/viewTracker');

// Una visita por usuario e hilo cada 30 min
const threadViews = createViewTracker();

// Convierte la lista plana de mensajes en un árbol de respuestas
const buildTree = (posts) => {
  const byId = new Map(posts.map((p) => [p.id, { ...p, replies: [] }]));
  const roots = [];
  byId.forEach((p) => {
    const parent = p.parentId && byId.get(p.parentId);
    (parent ? parent.replies : roots).push(p);
  });
  return roots;
};

// GET /api/threads/:id — hilo con sus mensajes en árbol y permisos del usuario
const getById = async (req, res) => {
  const thread = await loadThread(req.params.id);
  const { forum } = thread;
  const access = await assertCanView(req.user, forum.course);

  if (thread.authorId !== req.user.id && threadViews.shouldCount(`${thread.id}:${req.user.id}`)) {
    await ForumThread.increment({ views: 1 }, { where: { id: thread.id }, silent: true });
    thread.views += 1;
  }

  const [author, posts] = await Promise.all([
    thread.getAuthor({ attributes: authorInclude.attributes, include: authorInclude.include }),
    ForumPost.findAll({ where: { threadId: thread.id }, include: [authorInclude], order: [['createdAt', 'ASC'], ['id', 'ASC']] }),
  ]);

  const writable = canWrite(access, forum, thread);
  const serialized = posts.map((p) => {
    const data = p.toJSON();
    if (data.isDeleted) return { ...data, content: null, author: null, permissions: { canReply: false, canEdit: false, canDelete: false } };
    return {
      ...data,
      permissions: {
        canReply: writable,
        canEdit: canEdit(req.user, p, access, forum, thread),
        canDelete: canDelete(req.user, p, access),
      },
    };
  });

  const { forum: _omit, ...threadData } = thread.toJSON();
  res.json({
    data: {
      ...threadData,
      author,
      forum: { id: forum.id, title: forum.title, isLocked: forum.isLocked },
      course: { id: forum.course.id, title: forum.course.title },
      repliesCount: serialized.filter((p) => !p.isDeleted).length,
      permissions: {
        canReply: writable,
        canEdit: canEdit(req.user, thread, access, forum, thread),
        canDelete: canDelete(req.user, thread, access),
        canModerate: access.canManage,
      },
      posts: buildTree(serialized),
    },
  });
};

// PUT /api/threads/:id — solo el autor
const update = async (req, res) => {
  const thread = await loadThread(req.params.id);
  const access = await assertCanView(req.user, thread.forum.course);
  if (!canEdit(req.user, thread, access, thread.forum, thread)) {
    throw ApiError.forbidden('Solo el autor puede editar el hilo, y no si está cerrado');
  }

  const { title, content } = req.body;
  await thread.update({ ...compact({ title, content }), editedAt: new Date() });
  res.json({ data: await ForumThread.findByPk(thread.id, { include: [authorInclude] }) });
};

// PATCH /api/threads/:id/moderate — fijar / cerrar (docente o admin)
const moderate = async (req, res) => {
  const thread = await loadThread(req.params.id);
  assertCanManage(req.user, thread.forum.course);

  const { isPinned, isLocked } = req.body;
  await thread.update(compact({ isPinned, isLocked }));
  res.json({ data: await ForumThread.findByPk(thread.id, { include: [authorInclude] }) });
};

// DELETE /api/threads/:id — el autor solo si nadie más ha respondido; el docente siempre
const remove = async (req, res) => {
  const thread = await loadThread(req.params.id);
  const access = await assertCanView(req.user, thread.forum.course);
  if (!canDelete(req.user, thread, access)) throw ApiError.forbidden();

  if (!access.canManage) {
    const othersReplies = await ForumPost.count({
      where: { threadId: thread.id, authorId: { [Op.ne]: req.user.id }, isDeleted: false },
    });
    if (othersReplies > 0) throw ApiError.conflict('No puedes eliminar un hilo con respuestas de otros usuarios');
  }

  await thread.destroy();
  res.status(204).end();
};

// POST /api/threads/:id/posts — responder al hilo o a un mensaje (parentId)
const reply = async (req, res) => {
  const thread = await loadThread(req.params.id);
  const access = await assertCanView(req.user, thread.forum.course);
  if (!canWrite(access, thread.forum, thread)) throw ApiError.forbidden('El hilo o el foro está cerrado');

  const { content, parentId } = req.body;
  if (parentId) {
    const parent = await ForumPost.findByPk(parentId);
    if (!parent || parent.threadId !== thread.id) throw ApiError.badRequest('El mensaje al que respondes no pertenece a este hilo');
    if (parent.isDeleted) throw ApiError.badRequest('No puedes responder a un mensaje eliminado');
  }

  const post = await sequelize.transaction(async (transaction) => {
    const created = await ForumPost.create(
      { threadId: thread.id, authorId: req.user.id, parentId: parentId || null, content },
      { transaction }
    );
    await thread.update({ lastActivityAt: created.createdAt }, { transaction });
    return created;
  });

  res.status(201).json({ data: await ForumPost.findByPk(post.id, { include: [authorInclude] }) });
};

module.exports = { getById, update, moderate, remove, reply };
