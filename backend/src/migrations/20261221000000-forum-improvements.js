'use strict';

/**
 * Mejoras de foros:
 *  - forum_threads.last_activity_at: para ordenar hilos por actividad reciente
 *  - forum_threads.edited_at / forum_posts.edited_at: marca "editado"
 *  - forum_posts.is_deleted: borrado suave (conserva las respuestas de otros)
 */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.addColumn(
        'forum_threads',
        'last_activity_at',
        { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
        { transaction }
      );
      await queryInterface.addColumn('forum_threads', 'edited_at', { type: Sequelize.DATE }, { transaction });
      await queryInterface.addColumn(
        'forum_posts',
        'is_deleted',
        { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
        { transaction }
      );
      await queryInterface.addColumn('forum_posts', 'edited_at', { type: Sequelize.DATE }, { transaction });

      // Rellena la actividad de los hilos existentes con su último mensaje (o su creación)
      await queryInterface.sequelize.query(
        `UPDATE forum_threads t
         SET last_activity_at = COALESCE(
           (SELECT MAX(p.created_at) FROM forum_posts p WHERE p.thread_id = t.id),
           t.created_at
         )`,
        { transaction }
      );

      await queryInterface.addIndex('forum_threads', ['forum_id', 'is_pinned', 'last_activity_at'], { transaction });
      await queryInterface.addIndex('forum_posts', ['parent_id'], { transaction });
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.removeIndex('forum_posts', ['parent_id'], { transaction });
      await queryInterface.removeIndex('forum_threads', ['forum_id', 'is_pinned', 'last_activity_at'], { transaction });
      await queryInterface.removeColumn('forum_posts', 'edited_at', { transaction });
      await queryInterface.removeColumn('forum_posts', 'is_deleted', { transaction });
      await queryInterface.removeColumn('forum_threads', 'edited_at', { transaction });
      await queryInterface.removeColumn('forum_threads', 'last_activity_at', { transaction });
    });
  },
};
