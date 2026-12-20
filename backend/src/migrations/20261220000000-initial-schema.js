'use strict';

/**
 * Esquema inicial de la plataforma e-learning.
 * Crea todas las tablas en orden de dependencia y las elimina en orden inverso.
 */

// Orden de creación (las tablas referenciadas van primero)
const TABLES = [
  'roles',
  'users',
  'categories',
  'courses',
  'enrollments',
  'units',
  'lessons',
  'lesson_materials',
  'lesson_progress',
  'activities',
  'questions',
  'submissions',
  'grades',
  'forums',
  'forum_threads',
  'forum_posts',
  'announcements',
];

// Tipos ENUM que Postgres crea automáticamente (enum_<tabla>_<columna>)
const ENUMS = [
  'enum_courses_status',
  'enum_enrollments_status',
  'enum_lesson_materials_type',
  'enum_activities_type',
  'enum_questions_type',
  'enum_submissions_status',
];

module.exports = {
  async up(queryInterface, Sequelize) {
    const { INTEGER, STRING, TEXT, BOOLEAN, DATE, DATEONLY, DECIMAL, ENUM, JSONB } = Sequelize;

    // Helpers para no repetir código
    const id = { type: INTEGER, primaryKey: true, autoIncrement: true, allowNull: false };
    const timestamps = {
      created_at: { type: DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      updated_at: { type: DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
    };
    const fk = (table, { allowNull = false, onDelete = 'CASCADE' } = {}) => ({
      type: INTEGER,
      allowNull,
      references: { model: table, key: 'id' },
      onUpdate: 'CASCADE',
      onDelete,
    });

    await queryInterface.sequelize.transaction(async (transaction) => {
      const create = (name, attrs) =>
        queryInterface.createTable(name, { id, ...attrs, ...timestamps }, { transaction });
      const index = (table, fields, options = {}) =>
        queryInterface.addIndex(table, fields, { ...options, transaction });

      // ---------- Usuarios y roles ----------
      await create('roles', {
        name: { type: STRING(30), allowNull: false, unique: true },
        description: { type: STRING(255) },
      });

      await create('users', {
        first_name: { type: STRING(80), allowNull: false },
        last_name: { type: STRING(80), allowNull: false },
        email: { type: STRING(150), allowNull: false, unique: true },
        password: { type: STRING(255), allowNull: false },
        role_id: fk('roles', { onDelete: 'RESTRICT' }),
        avatar_url: { type: STRING(500) },
        bio: { type: TEXT },
        is_active: { type: BOOLEAN, allowNull: false, defaultValue: true },
        last_login_at: { type: DATE },
      });
      await index('users', ['role_id']);

      // ---------- Cursos ----------
      await create('categories', {
        name: { type: STRING(100), allowNull: false, unique: true },
        description: { type: TEXT },
      });

      await create('courses', {
        title: { type: STRING(200), allowNull: false },
        slug: { type: STRING(220), allowNull: false, unique: true },
        description: { type: TEXT },
        thumbnail_url: { type: STRING(500) },
        teacher_id: fk('users', { onDelete: 'RESTRICT' }),
        category_id: fk('categories', { allowNull: true, onDelete: 'SET NULL' }),
        status: { type: ENUM('draft', 'published', 'archived'), allowNull: false, defaultValue: 'draft' },
        start_date: { type: DATEONLY },
        end_date: { type: DATEONLY },
      });
      await index('courses', ['teacher_id']);
      await index('courses', ['category_id']);
      await index('courses', ['status']);

      await create('enrollments', {
        user_id: fk('users'),
        course_id: fk('courses'),
        status: { type: ENUM('active', 'completed', 'dropped'), allowNull: false, defaultValue: 'active' },
        progress: { type: DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
        enrolled_at: { type: DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
        completed_at: { type: DATE },
      });
      await index('enrollments', ['user_id', 'course_id'], { unique: true });
      await index('enrollments', ['course_id']);

      // ---------- Contenido ----------
      await create('units', {
        course_id: fk('courses'),
        title: { type: STRING(200), allowNull: false },
        description: { type: TEXT },
        position: { type: INTEGER, allowNull: false, defaultValue: 0 },
      });
      await index('units', ['course_id', 'position']);

      await create('lessons', {
        unit_id: fk('units'),
        title: { type: STRING(200), allowNull: false },
        content: { type: TEXT },
        video_url: { type: STRING(500) },
        duration_minutes: { type: INTEGER },
        position: { type: INTEGER, allowNull: false, defaultValue: 0 },
        is_published: { type: BOOLEAN, allowNull: false, defaultValue: false },
      });
      await index('lessons', ['unit_id', 'position']);

      await create('lesson_materials', {
        lesson_id: fk('lessons'),
        title: { type: STRING(200), allowNull: false },
        type: { type: ENUM('pdf', 'video', 'link', 'file', 'other'), allowNull: false, defaultValue: 'link' },
        url: { type: STRING(500), allowNull: false },
      });
      await index('lesson_materials', ['lesson_id']);

      await create('lesson_progress', {
        user_id: fk('users'),
        lesson_id: fk('lessons'),
        completed: { type: BOOLEAN, allowNull: false, defaultValue: false },
        completed_at: { type: DATE },
      });
      await index('lesson_progress', ['user_id', 'lesson_id'], { unique: true });

      // ---------- Actividades y calificaciones ----------
      await create('activities', {
        course_id: fk('courses'),
        unit_id: fk('units', { allowNull: true, onDelete: 'SET NULL' }),
        title: { type: STRING(200), allowNull: false },
        description: { type: TEXT },
        type: { type: ENUM('assignment', 'quiz', 'exam', 'project'), allowNull: false, defaultValue: 'assignment' },
        max_score: { type: DECIMAL(6, 2), allowNull: false, defaultValue: 100 },
        weight: { type: DECIMAL(5, 2), allowNull: false, defaultValue: 0 },
        available_from: { type: DATE },
        due_date: { type: DATE },
        allow_late: { type: BOOLEAN, allowNull: false, defaultValue: false },
        max_attempts: { type: INTEGER, allowNull: false, defaultValue: 1 },
        is_published: { type: BOOLEAN, allowNull: false, defaultValue: false },
      });
      await index('activities', ['course_id']);
      await index('activities', ['unit_id']);
      await index('activities', ['due_date']);

      await create('questions', {
        activity_id: fk('activities'),
        statement: { type: TEXT, allowNull: false },
        type: {
          type: ENUM('multiple_choice', 'true_false', 'short_answer', 'essay'),
          allowNull: false,
          defaultValue: 'multiple_choice',
        },
        options: { type: JSONB },
        correct_answer: { type: JSONB },
        points: { type: DECIMAL(6, 2), allowNull: false, defaultValue: 1 },
        position: { type: INTEGER, allowNull: false, defaultValue: 0 },
      });
      await index('questions', ['activity_id', 'position']);

      await create('submissions', {
        activity_id: fk('activities'),
        student_id: fk('users'),
        content: { type: TEXT },
        file_url: { type: STRING(500) },
        answers: { type: JSONB },
        attempt: { type: INTEGER, allowNull: false, defaultValue: 1 },
        status: {
          type: ENUM('draft', 'submitted', 'late', 'graded', 'returned'),
          allowNull: false,
          defaultValue: 'draft',
        },
        submitted_at: { type: DATE },
      });
      await index('submissions', ['activity_id', 'student_id', 'attempt'], { unique: true });
      await index('submissions', ['student_id']);

      await create('grades', {
        activity_id: fk('activities'),
        student_id: fk('users'),
        submission_id: fk('submissions', { allowNull: true, onDelete: 'SET NULL' }),
        score: { type: DECIMAL(6, 2), allowNull: false },
        feedback: { type: TEXT },
        graded_by_id: fk('users', { allowNull: true, onDelete: 'SET NULL' }),
        graded_at: { type: DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
      });
      await index('grades', ['activity_id', 'student_id'], { unique: true });
      await index('grades', ['student_id']);

      // ---------- Foros y anuncios ----------
      await create('forums', {
        course_id: fk('courses'),
        title: { type: STRING(200), allowNull: false },
        description: { type: TEXT },
        is_locked: { type: BOOLEAN, allowNull: false, defaultValue: false },
      });
      await index('forums', ['course_id']);

      await create('forum_threads', {
        forum_id: fk('forums'),
        author_id: fk('users'),
        title: { type: STRING(200), allowNull: false },
        content: { type: TEXT, allowNull: false },
        is_pinned: { type: BOOLEAN, allowNull: false, defaultValue: false },
        is_locked: { type: BOOLEAN, allowNull: false, defaultValue: false },
        views: { type: INTEGER, allowNull: false, defaultValue: 0 },
      });
      await index('forum_threads', ['forum_id']);

      await create('forum_posts', {
        thread_id: fk('forum_threads'),
        author_id: fk('users'),
        parent_id: fk('forum_posts', { allowNull: true }),
        content: { type: TEXT, allowNull: false },
      });
      await index('forum_posts', ['thread_id']);

      await create('announcements', {
        course_id: fk('courses'),
        author_id: fk('users'),
        title: { type: STRING(200), allowNull: false },
        content: { type: TEXT, allowNull: false },
      });
      await index('announcements', ['course_id']);
    });
  },

  async down(queryInterface) {
    await queryInterface.sequelize.transaction(async (transaction) => {
      for (const table of [...TABLES].reverse()) {
        await queryInterface.dropTable(table, { transaction });
      }
      for (const type of ENUMS) {
        await queryInterface.sequelize.query(`DROP TYPE IF EXISTS "${type}";`, { transaction });
      }
    });
  },
};
