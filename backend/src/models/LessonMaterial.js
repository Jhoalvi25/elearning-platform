// Material de apoyo de una clase (PDF, enlace, archivo...)
module.exports = (sequelize, DataTypes) => {
  const LessonMaterial = sequelize.define(
    'LessonMaterial',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      lessonId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      type: {
        type: DataTypes.ENUM('pdf', 'video', 'link', 'file', 'other'),
        allowNull: false,
        defaultValue: 'link',
      },
      // Enlace externo (url) o archivo subido (storagePath): uno de los dos
      url: { type: DataTypes.STRING(500) },
      storagePath: { type: DataTypes.STRING(500) },
      fileName: { type: DataTypes.STRING(255) },
      mimeType: { type: DataTypes.STRING(150) },
      fileSize: { type: DataTypes.INTEGER },
    },
    {
      tableName: 'lesson_materials',
      validate: {
        urlOrFile() {
          if (!this.url && !this.storagePath) throw new Error('El material necesita una URL o un archivo');
        },
      },
    }
  );

  LessonMaterial.associate = (models) => {
    LessonMaterial.belongsTo(models.Lesson, { foreignKey: 'lessonId', as: 'lesson' });
  };

  return LessonMaterial;
};
