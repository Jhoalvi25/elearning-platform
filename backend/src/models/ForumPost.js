// Respuesta dentro de un hilo. parentId permite respuestas anidadas.
module.exports = (sequelize, DataTypes) => {
  const ForumPost = sequelize.define(
    'ForumPost',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      threadId: { type: DataTypes.INTEGER, allowNull: false },
      authorId: { type: DataTypes.INTEGER, allowNull: false },
      parentId: { type: DataTypes.INTEGER },
      content: { type: DataTypes.TEXT, allowNull: false },
      // Borrado suave: si el mensaje tiene respuestas, se oculta en lugar de borrarse
      isDeleted: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      editedAt: { type: DataTypes.DATE },
    },
    { tableName: 'forum_posts' }
  );

  ForumPost.associate = (models) => {
    ForumPost.belongsTo(models.ForumThread, { foreignKey: 'threadId', as: 'thread' });
    ForumPost.belongsTo(models.User, { foreignKey: 'authorId', as: 'author' });
    ForumPost.belongsTo(models.ForumPost, { foreignKey: 'parentId', as: 'parent' });
    ForumPost.hasMany(models.ForumPost, { foreignKey: 'parentId', as: 'replies' });
  };

  return ForumPost;
};
