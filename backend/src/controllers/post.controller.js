const { ForumPost } = require('../models');
const ApiError = require('../utils/ApiError');
const { loadPost, assertCanView } = require('../services/courseAccess');
const { authorInclude, canEdit, canDelete } = require('../services/forumRules');

const DELETED_PLACEHOLDER = '[mensaje eliminado]';

const loadWithAccess = async (req) => {
  const post = await loadPost(req.params.id);
  if (post.isDeleted) throw ApiError.notFound('Mensaje no encontrado');
  const { thread } = post;
  const access = await assertCanView(req.user, thread.forum.course);
  return { post, thread, forum: thread.forum, access };
};

// PUT /api/posts/:id — solo el autor, mientras el hilo esté abierto
const update = async (req, res) => {
  const { post, thread, forum, access } = await loadWithAccess(req);
  if (!canEdit(req.user, post, access, forum, thread)) {
    throw ApiError.forbidden('Solo el autor puede editar el mensaje, y no si el hilo está cerrado');
  }

  await post.update({ content: req.body.content, editedAt: new Date() });
  res.json({ data: await ForumPost.findByPk(post.id, { include: [authorInclude] }) });
};

// DELETE /api/posts/:id — si tiene respuestas se oculta (borrado suave) para no perderlas
const remove = async (req, res) => {
  const { post, access } = await loadWithAccess(req);
  if (!canDelete(req.user, post, access)) throw ApiError.forbidden();

  const replies = await ForumPost.count({ where: { parentId: post.id } });
  if (replies > 0) {
    await post.update({ isDeleted: true, content: DELETED_PLACEHOLDER });
  } else {
    await post.destroy();
  }
  res.status(204).end();
};

module.exports = { update, remove };
