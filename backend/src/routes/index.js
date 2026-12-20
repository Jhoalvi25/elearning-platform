const { Router } = require('express');
const { sequelize } = require('../models');

const router = Router();

// Comprobación de estado (útil para despliegues y monitoreo)
router.get('/health', async (req, res) => {
  await sequelize.authenticate();
  res.json({ status: 'ok', database: 'connected', timestamp: new Date().toISOString() });
});

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));
router.use('/categories', require('./category.routes'));
router.use('/courses', require('./course.routes'));
router.use('/units', require('./unit.routes'));
router.use('/lessons', require('./lesson.routes'));
router.use('/materials', require('./material.routes'));
router.use('/activities', require('./activity.routes'));
router.use('/questions', require('./question.routes'));
router.use('/submissions', require('./submission.routes'));
router.use('/forums', require('./forum.routes'));
router.use('/threads', require('./thread.routes'));
router.use('/posts', require('./post.routes'));
router.use('/announcements', require('./announcement.routes'));

module.exports = router;
