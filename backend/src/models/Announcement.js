// Anuncio del docente para todo el curso
module.exports = (sequelize, DataTypes) => {
  const Announcement = sequelize.define(
    'Announcement',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      courseId: { type: DataTypes.INTEGER, allowNull: false },
      authorId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      content: { type: DataTypes.TEXT, allowNull: false },
    },
    { tableName: 'announcements' }
  );

  Announcement.associate = (models) => {
    Announcement.belongsTo(models.Course, { foreignKey: 'courseId', as: 'course' });
    Announcement.belongsTo(models.User, { foreignKey: 'authorId', as: 'author' });
  };

  return Announcement;
};
