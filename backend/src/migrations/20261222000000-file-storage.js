'use strict';

/**
 * Archivos subidos (Supabase Storage / disco local):
 *  - lesson_materials: un material puede ser un enlace (url) o un archivo (storage_path)
 *  - submissions: la entrega puede llevar un archivo adjunto
 */
const FILE_COLUMNS = (Sequelize) => ({
  storage_path: { type: Sequelize.STRING(500) },
  file_name: { type: Sequelize.STRING(255) },
  mime_type: { type: Sequelize.STRING(150) },
  file_size: { type: Sequelize.INTEGER },
});

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const table of ['lesson_materials', 'submissions']) {
        for (const [column, spec] of Object.entries(FILE_COLUMNS(Sequelize))) {
          await queryInterface.addColumn(table, column, spec, { transaction });
        }
      }
      await queryInterface.changeColumn('lesson_materials', 'url', { type: Sequelize.STRING(500), allowNull: true }, { transaction });
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.sequelize.query(`DELETE FROM lesson_materials WHERE url IS NULL`, { transaction });
      await queryInterface.changeColumn('lesson_materials', 'url', { type: Sequelize.STRING(500), allowNull: false }, { transaction });
      for (const table of ['lesson_materials', 'submissions']) {
        for (const column of Object.keys(FILE_COLUMNS(Sequelize))) {
          await queryInterface.removeColumn(table, column, { transaction });
        }
      }
    });
  },
};
