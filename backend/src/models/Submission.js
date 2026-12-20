// Entrega de un estudiante para una actividad
module.exports = (sequelize, DataTypes) => {
  const Submission = sequelize.define(
    'Submission',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      activityId: { type: DataTypes.INTEGER, allowNull: false },
      studentId: { type: DataTypes.INTEGER, allowNull: false },
      content: { type: DataTypes.TEXT },
      fileUrl: { type: DataTypes.STRING(500) },
      // Archivo adjunto subido al almacenamiento privado
      storagePath: { type: DataTypes.STRING(500) },
      fileName: { type: DataTypes.STRING(255) },
      mimeType: { type: DataTypes.STRING(150) },
      fileSize: { type: DataTypes.INTEGER },
      // Respuestas de cuestionario: { "<questionId>": <respuesta> }
      answers: { type: DataTypes.JSONB },
      attempt: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 1 },
      status: {
        type: DataTypes.ENUM('draft', 'submitted', 'late', 'graded', 'returned'),
        allowNull: false,
        defaultValue: 'draft',
      },
      submittedAt: { type: DataTypes.DATE },
    },
    {
      tableName: 'submissions',
      indexes: [{ unique: true, fields: ['activity_id', 'student_id', 'attempt'] }],
    }
  );

  Submission.associate = (models) => {
    Submission.belongsTo(models.Activity, { foreignKey: 'activityId', as: 'activity' });
    Submission.belongsTo(models.User, { foreignKey: 'studentId', as: 'student' });
    Submission.hasOne(models.Grade, { foreignKey: 'submissionId', as: 'grade' });
  };

  return Submission;
};
