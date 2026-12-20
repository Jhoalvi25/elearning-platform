// Pregunta de un cuestionario/examen
module.exports = (sequelize, DataTypes) => {
  const Question = sequelize.define(
    'Question',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      activityId: { type: DataTypes.INTEGER, allowNull: false },
      statement: { type: DataTypes.TEXT, allowNull: false },
      type: {
        type: DataTypes.ENUM('multiple_choice', 'true_false', 'short_answer', 'essay'),
        allowNull: false,
        defaultValue: 'multiple_choice',
      },
      // Ej: ["Opción A", "Opción B", "Opción C"]
      options: { type: DataTypes.JSONB },
      // Ej: 1 (índice), true, "texto"... Nunca se envía al estudiante
      correctAnswer: { type: DataTypes.JSONB },
      points: { type: DataTypes.DECIMAL(6, 2), allowNull: false, defaultValue: 1 },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    {
      tableName: 'questions',
      scopes: { forStudent: { attributes: { exclude: ['correctAnswer'] } } },
    }
  );

  Question.associate = (models) => {
    Question.belongsTo(models.Activity, { foreignKey: 'activityId', as: 'activity' });
  };

  return Question;
};
