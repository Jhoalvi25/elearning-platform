// Calificación de un estudiante en una actividad (una por actividad y estudiante)
module.exports = (sequelize, DataTypes) => {
  const Grade = sequelize.define(
    'Grade',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      activityId: { type: DataTypes.INTEGER, allowNull: false },
      studentId: { type: DataTypes.INTEGER, allowNull: false },
      // Opcional: permite calificar sin entrega (ej. examen presencial)
      submissionId: { type: DataTypes.INTEGER },
      score: { type: DataTypes.DECIMAL(6, 2), allowNull: false, validate: { min: 0 } },
      feedback: { type: DataTypes.TEXT },
      gradedById: { type: DataTypes.INTEGER },
      gradedAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    {
      tableName: 'grades',
      indexes: [{ unique: true, fields: ['activity_id', 'student_id'] }],
    }
  );

  Grade.associate = (models) => {
    Grade.belongsTo(models.Activity, { foreignKey: 'activityId', as: 'activity' });
    Grade.belongsTo(models.User, { foreignKey: 'studentId', as: 'student' });
    Grade.belongsTo(models.Submission, { foreignKey: 'submissionId', as: 'submission' });
    Grade.belongsTo(models.User, { foreignKey: 'gradedById', as: 'gradedBy' });
  };

  return Grade;
};
