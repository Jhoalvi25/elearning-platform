// Actividad evaluable: tarea, cuestionario, examen o proyecto
module.exports = (sequelize, DataTypes) => {
  const Activity = sequelize.define(
    'Activity',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      courseId: { type: DataTypes.INTEGER, allowNull: false },
      unitId: { type: DataTypes.INTEGER },
      title: { type: DataTypes.STRING(200), allowNull: false },
      description: { type: DataTypes.TEXT },
      type: {
        type: DataTypes.ENUM('assignment', 'quiz', 'exam', 'project'),
        allowNull: false,
        defaultValue: 'assignment',
      },
      maxScore: {
        type: DataTypes.DECIMAL(6, 2),
        allowNull: false,
        defaultValue: 100,
        validate: { min: 0 },
      },
      // Peso porcentual en la nota final del curso (0-100)
      weight: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
        defaultValue: 0,
        validate: { min: 0, max: 100 },
      },
      availableFrom: { type: DataTypes.DATE },
      dueDate: { type: DataTypes.DATE },
      allowLate: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      maxAttempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1, validate: { min: 1 } },
      isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
    },
    { tableName: 'activities' }
  );

  Activity.associate = (models) => {
    Activity.belongsTo(models.Course, { foreignKey: 'courseId', as: 'course' });
    Activity.belongsTo(models.Unit, { foreignKey: 'unitId', as: 'unit' });
    Activity.hasMany(models.Question, { foreignKey: 'activityId', as: 'questions' });
    Activity.hasMany(models.Submission, { foreignKey: 'activityId', as: 'submissions' });
    Activity.hasMany(models.Grade, { foreignKey: 'activityId', as: 'grades' });
  };

  return Activity;
};
