const { body, query } = require('express-validator');
const { idParam } = require('./common');

module.exports = {
  byCourse: [idParam('courseId')],
  listStudents: [
    idParam('courseId'),
    query('status').optional().isIn(['active', 'completed', 'dropped']),
    query('search').optional().isString().trim(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  addStudent: [idParam('courseId'), body('userId').isInt({ min: 1 }).withMessage('userId inválido').toInt()],
  removeStudent: [idParam('courseId'), idParam('userId')],
};
