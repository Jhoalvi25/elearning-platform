// Tema / hilo de discusión dentro de un foro
module.exports = (sequelize, DataTypes) => {
  const ForumThread = sequelize.define(
    'ForumThread',
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      forumId: { type: DataTypes.INTEGER, allowNull: false },
      authorId: { type: DataTypes.INTEGER, allowNull: false },
      title: { type: DataTypes.STRING(200), allowNull: false },
      content: { type: DataTypes.TEXT, allowNull: false },
      isPinned: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      isLocked: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      views: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      lastActivityAt: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      editedAt: { type: DataTypes.DATE },
    },
    { tableName: 'forum_threads' }
  );

  ForumThread.associate = (models) => {
    ForumThread.belongsTo(models.Forum, { foreignKey: 'forumId', as: 'forum' });
    ForumThread.belongsTo(models.User, { foreignKey: 'authorId', as: 'author' });
    ForumThread.hasMany(models.ForumPost, { foreignKey: 'threadId', as: 'posts' });
  };

  return ForumThread;
};
