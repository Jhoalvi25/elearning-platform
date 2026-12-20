// Foro de un curso (un curso puede tener varios: general, dudas, etc.)
module.exports = (sequelize, DataTypes) => {
  const Forum = sequelize.define(
    'Forum',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      courseId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      description: { type: DataTypes.TEXT },
      isLocked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    { tableName: 'forums' }
  );

  Forum.associate = (models) => {
    Forum.belongsTo(models.Course, { foreignKey: 'courseId', as: 'course' });
    Forum.hasMany(models.ForumThread, { foreignKey: 'forumId', as: 'threads' });
  };

  return Forum;
};
