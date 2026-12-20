// Validadores de foros, hilos, mensajes y anuncios
const { body, query } = require('express-validator');
const { idParam } = require('./common');

const opt = (chain, optional) => (optional ? chain.optional() : chain);

const title = (optional) =>
  opt(body('title'), optional)
    .isString().trim().isLength({ min: 3, max: 200 }).withMessage('El título debe tener entre 3 y 200 caracteres');

const content = (optional) =>
  opt(body('content'), optional)
    .isString().trim().isLength({ min: 1, max: 20000 }).withMessage('El contenido debe tener entre 1 y 20000 caracteres');

const pagination = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

module.exports = {
  byCourse: [idParam('courseId'), ...pagination],
  byId: [idParam()],

  createForum: [
    idParam('courseId'),
    title(false),
    body('description').optional({ values: 'null' }).isString().isLength({ max: 2000 }),
    body('isLocked').optional().isBoolean().toBoolean(),
  ],
  updateForum: [
    idParam(),
    title(true),
    body('description').optional({ values: 'null' }).isString().isLength({ max: 2000 }),
    body('isLocked').optional().isBoolean().toBoolean(),
  ],

  listThreads: [idParam(), query('search').optional().isString().trim(), ...pagination],
  createThread: [idParam(), title(false), content(false)],
  updateThread: [idParam(), title(true), content(true)],
  moderateThread: [
    idParam(),
    body('isPinned').optional().isBoolean().toBoolean(),
    body('isLocked').optional().isBoolean().toBoolean(),
    body().custom((b) => {
      if (b.isPinned === undefined && b.isLocked === undefined) throw new Error('Envía isPinned y/o isLocked');
      return true;
    }),
  ],

  createPost: [idParam(), content(false), body('parentId').optional({ values: 'null' }).isInt({ min: 1 }).toInt()],
  updatePost: [idParam(), content(false)],

  createAnnouncement: [idParam('courseId'), title(false), content(false)],
  updateAnnouncement: [idParam(), title(true), content(true)],
  feed: [query('limit').optional().isInt({ min: 1, max: 50 })],
};
