const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 10;

module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      firstName: { type: DataTypes.STRING(80), allowNull: false, validate: { notEmpty: true } },
      lastName: { type: DataTypes.STRING(80), allowNull: false, validate: { notEmpty: true } },
      email: {
        type: DataTypes.STRING(150),
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
        set(value) {
          this.setDataValue('email', value.trim().toLowerCase());
        },
      },
      password: {
        type: DataTypes.STRING(255),
        allowNull: false,
        validate: { len: [8, 255] },
      },
      roleId: { type: DataTypes.INTEGER, allowNull: false },
      avatarUrl: { type: DataTypes.STRING(500) },
      bio: { type: DataTypes.TEXT },
      isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
      lastLoginAt: { type: DataTypes.DATE },
    },
    {
      tableName: 'users',
      // Por defecto nunca se devuelve el password en las consultas
      defaultScope: { attributes: { exclude: ['password'] } },
      scopes: { withPassword: { attributes: { include: ['password'] } } },
      hooks: {
        beforeSave: async (user) => {
          if (user.changed('password')) {
            user.password = await bcrypt.hash(user.password, SALT_ROUNDS);
          }
        },
      },
    }
  );

  User.prototype.validPassword = function validPassword(plain) {
    return bcrypt.compare(plain, this.password);
  };

  User.prototype.toJSON = function toJSON() {
    const values = { ...this.get() };
    delete values.password;
    return values;
  };

  User.associate = (models) => {
    User.belongsTo(models.Role, { foreignKey: 'roleId', as: 'role' });

    // Como docente
    User.hasMany(models.Course, { foreignKey: 'teacherId', as: 'taughtCourses' });

    // Como estudiante
    User.hasMany(models.Enrollment, { foreignKey: 'userId', as: 'enrollments' });
    User.belongsToMany(models.Course, {
      through: models.Enrollment,
      foreignKey: 'userId',
      otherKey: 'courseId',
      as: 'enrolledCourses',
    });
    User.hasMany(models.LessonProgress, { foreignKey: 'userId', as: 'lessonProgress' });
    User.hasMany(models.Submission, { foreignKey: 'studentId', as: 'submissions' });
    User.hasMany(models.Grade, { foreignKey: 'studentId', as: 'grades' });

    // Foros y anuncios
    User.hasMany(models.ForumThread, { foreignKey: 'authorId', as: 'threads' });
    User.hasMany(models.ForumPost, { foreignKey: 'authorId', as: 'posts' });
    User.hasMany(models.Announcement, { foreignKey: 'authorId', as: 'announcements' });
  };

  return User;
};
