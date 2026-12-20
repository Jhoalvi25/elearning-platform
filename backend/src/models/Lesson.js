// Clase (lección) dentro de una unidad
module.exports = (sequelize, DataTypes) => {
  const Lesson = sequelize.define(
    'Lesson',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      unitId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      content: { type: DataTypes.TEXT },
      videoUrl: { type: DataTypes.STRING(500) },
      durationMinutes: { type: DataTypes.INTEGER, validate: { min: 0 } },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    { tableName: 'lessons' }
  );

  Lesson.associate = (models) => {
    Lesson.belongsTo(models.Unit, { foreignKey: 'unitId', as: 'unit' });
    Lesson.hasMany(models.LessonMaterial, { foreignKey: 'lessonId', as: 'materials' });
    Lesson.hasMany(models.LessonProgress, { foreignKey: 'lessonId', as: 'progress' });
  };

  return Lesson;
};
