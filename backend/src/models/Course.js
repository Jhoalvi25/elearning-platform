module.exports = (sequelize, DataTypes) => {
  const Course = sequelize.define(
    'Course',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      title: { type: DataTypes.STRING(200), allowNull: false, validate: { notEmpty: true } },
      slug: { type: DataTypes.STRING(220), allowNull: false, unique: true },
      description: { type: DataTypes.TEXT },
      thumbnailUrl: { type: DataTypes.STRING(500) },
      teacherId: { type: DataTypes.INTEGER, allowNull: false },
      categoryId: { type: DataTypes.INTEGER },
      status: {
        type: DataTypes.ENUM('draft', 'published', 'archived'),
        allowNull: false,
        defaultValue: 'draft',
      },
      startDate: { type: DataTypes.DATEONLY },
      endDate: { type: DataTypes.DATEONLY },
    },
    { tableName: 'courses' }
  );

  Course.associate = (models) => {
    Course.belongsTo(models.User, { foreignKey: 'teacherId', as: 'teacher' });
    Course.belongsTo(models.Category, { foreignKey: 'categoryId', as: 'category' });

    Course.hasMany(models.Enrollment, { foreignKey: 'courseId', as: 'enrollments' });
    Course.belongsToMany(models.User, {
      through: models.Enrollment,
      foreignKey: 'courseId',
      otherKey: 'userId',
      as: 'students',
    });

    Course.hasMany(models.Unit, { foreignKey: 'courseId', as: 'units' });
    Course.hasMany(models.Activity, { foreignKey: 'courseId', as: 'activities' });
    Course.hasMany(models.Forum, { foreignKey: 'courseId', as: 'forums' });
    Course.hasMany(models.Announcement, { foreignKey: 'courseId', as: 'announcements' });
  };

  return Course;
};
