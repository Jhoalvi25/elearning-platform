// Reglas de permisos dentro de los foros
const { User, Role } = require('../models');

const authorInclude = {
  model: User,
  as: 'author',
  attributes: ['id', 'firstName', 'lastName', 'avatarUrl'],
  include: [{ model: Role, as: 'role', attributes: ['name'] }],
};

// Un foro o hilo cerrado solo admite mensajes del docente/admin
const canWrite = (access, forum, thread) => access.canManage || (!forum.isLocked && !thread?.isLocked);

// El autor edita lo suyo mientras no esté cerrado. El docente modera (borra), pero no reescribe a otros.
const canEdit = (user, item, access, forum, thread) =>
  item.authorId === user.id && (access.canManage || (!forum.isLocked && !thread?.isLocked));

const canDelete = (user, item, access) => access.canManage || item.authorId === user.id;

module.exports = { authorInclude, canWrite, canEdit, canDelete };
