// Unidad / módulo / semana de un curso. Agrupa clases y actividades.
module.exports = (sequelize, DataTypes) => {
  const Unit = sequelize.define(
    'Unit',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      courseId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      description: { type: DataTypes.TEXT },
      position: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
    },
    { tableName: 'units' }
  );

  Unit.associate = (models) => {
    Unit.belongsTo(models.Course, { foreignKey: 'courseId', as: 'course' });
    Unit.hasMany(models.Lesson, { foreignKey: 'unitId', as: 'lessons' });
    Unit.hasMany(models.Activity, { foreignKey: 'unitId', as: 'activities' });
  };

  return Unit;
};
