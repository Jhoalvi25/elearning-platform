// Registro de qué clases ha completado cada estudiante
module.exports = (sequelize, DataTypes) => {
  const LessonProgress = sequelize.define(
    'LessonProgress',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      userId: { type: DataTypes.INTEGER, allowNull: false },
      lessonId: { type: DataTypes.INTEGER, allowNull: false },
      completed: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      completedAt: { type: DataTypes.DATE },
    },
    {
      tableName: 'lesson_progress',
      indexes: [{ unique: true, fields: ['user_id', 'lesson_id'] }],
    }
  );

  LessonProgress.associate = (models) => {
    LessonProgress.belongsTo(models.User, { foreignKey: 'userId', as: 'student' });
    LessonProgress.belongsTo(models.Lesson, { foreignKey: 'lessonId', as: 'lesson' });
  };

  return LessonProgress;
};
