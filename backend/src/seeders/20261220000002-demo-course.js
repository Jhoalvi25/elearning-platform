'use strict';

const SLUG = 'introduccion-a-javascript';

// Curso de demostración con contenido, actividad, inscripción y foro
module.exports = {
  async up() {
    const db = require('../models');
    const { sequelize, User, Category, Course } = db;

    try {
      // Idempotente: si el curso de demostración ya existe, no hace nada
      if (await Course.findOne({ where: { slug: SLUG } })) {
        console.log('Curso de demostración ya existente: se omite');
        return;
      }
      await sequelize.transaction(async (transaction) => {
        const teacher = await User.findOne({ where: { email: 'docente@elearning.com' }, transaction });
        const student = await User.findOne({ where: { email: 'estudiante@elearning.com' }, transaction });

        const [category] = await Category.findOrCreate({
          where: { name: 'Programación' },
          defaults: { description: 'Cursos de desarrollo de software' },
          transaction,
        });

        const course = await Course.create(
          {
            title: 'Introducción a JavaScript',
            slug: SLUG,
            description: 'Aprende los fundamentos de JavaScript desde cero.',
            teacherId: teacher.id,
            categoryId: category.id,
            status: 'published',
            startDate: '2027-01-10',
            endDate: '2027-03-30',
          },
          { transaction }
        );

        const unit = await course.createUnit(
          { title: 'Unidad 1: Fundamentos', description: 'Variables, tipos y operadores', position: 1 },
          { transaction }
        );

        const lesson = await unit.createLesson(
          {
            title: 'Variables y tipos de datos',
            content: 'En esta clase veremos let, const y los tipos primitivos.',
            videoUrl: 'https://example.com/video/variables',
            durationMinutes: 25,
            position: 1,
            isPublished: true,
          },
          { transaction }
        );
        await lesson.createMaterial(
          { title: 'Guía de variables (PDF)', type: 'pdf', url: 'https://example.com/guia-variables.pdf' },
          { transaction }
        );

        const quiz = await course.createActivity(
          {
            unitId: unit.id,
            title: 'Cuestionario: Fundamentos',
            description: 'Evalúa lo aprendido en la Unidad 1.',
            type: 'quiz',
            maxScore: 10,
            weight: 20,
            dueDate: new Date('2027-01-31T23:59:00'),
            isPublished: true,
          },
          { transaction }
        );
        await quiz.createQuestion(
          {
            statement: '¿Qué palabra clave declara una constante?',
            type: 'multiple_choice',
            options: ['var', 'let', 'const'],
            correctAnswer: 2,
            points: 5,
            position: 1,
          },
          { transaction }
        );
        await quiz.createQuestion(
          {
            statement: 'typeof null devuelve "object".',
            type: 'true_false',
            correctAnswer: true,
            points: 5,
            position: 2,
          },
          { transaction }
        );

        await course.createEnrollment({ userId: student.id }, { transaction });

        await course.createAnnouncement(
          { authorId: teacher.id, title: '¡Bienvenidos!', content: 'El curso inicia el 10 de enero.' },
          { transaction }
        );

        const forum = await course.createForum(
          { title: 'Foro general', description: 'Dudas y discusión del curso' },
          { transaction }
        );
        const thread = await forum.createThread(
          { authorId: student.id, title: '¿Diferencia entre let y var?', content: 'No me queda clara la diferencia.' },
          { transaction }
        );
        await thread.createPost(
          { authorId: teacher.id, content: 'let tiene alcance de bloque; var, de función.' },
          { transaction }
        );
      });
    } finally {
      await sequelize.close();
    }
  },

  async down(queryInterface) {
    // ON DELETE CASCADE elimina unidades, clases, actividades, foros, etc.
    await queryInterface.bulkDelete('courses', { slug: SLUG });
    await queryInterface.bulkDelete('categories', { name: 'Programación' });
  },
};
