// Roles del sistema: admin, teacher, student
module.exports = (sequelize, DataTypes) => {
  const Role = sequelize.define(
    'Role',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      name: {
        type: DataTypes.STRING(30),
        allowNull: false,
        unique: true,
        validate: { isIn: [['admin', 'teacher', 'student']] },
      },
      description: { type: DataTypes.STRING(255) },
    },
    { tableName: 'roles' }
  );

  Role.associate = (models) => {
    Role.hasMany(models.User, { foreignKey: 'roleId', as: 'users' });
  };

  return Role;
};
