'use strict';

/**
 * Datos de demostración para presentaciones: docentes, estudiantes, categorías,
 * cursos con clases, actividades, entregas, notas, foros y anuncios.
 *
 *  - Las fechas son RELATIVAS al día en que se ejecuta (cursos en curso,
 *    entregas vencidas y calificadas, otras por vencer...).
 *  - Es determinista (PRNG con semilla) e idempotente: si ya existe, no hace nada.
 *  - Todo va en una transacción con inserciones masivas (pocas idas a la BD).
 *  - El contenido está en src/demo-data/showcase.js.
 */

const bcrypt = require('bcryptjs');
const { TEACHERS, STUDENTS, CATEGORIES, COURSES, FEEDBACK, SUBMISSION_TEXTS } = require('../demo-data/showcase');

const DEMO_PASSWORD = 'Password123!';
const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;
const INTRO_SLUG = 'introduccion-a-javascript'; // curso del seeder anterior

const ascii = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const studentEmail = ([first, last]) => `${ascii(first)}.${ascii(last)}@elearning.com`;

// Generador pseudoaleatorio con semilla (mismos datos en cada ejecución)
const mulberry32 = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

module.exports = {
  async up(queryInterface) {
    const sql = queryInterface.sequelize;
    const [[already]] = await sql.query('SELECT id FROM courses WHERE slug = :slug', {
      replacements: { slug: COURSES[0].slug },
    });
    if (already) {
      console.log('Datos de demostración ya existentes: se omite');
      return;
    }

    const rand = mulberry32(20261222);
    const between = (a, b) => a + rand() * (b - a);
    const pick = (arr) => arr[Math.floor(rand() * arr.length)];
    const shuffle = (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };
    const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
    const round2 = (n) => Math.round(n * 100) / 100;

    const NOW = Date.now();
    const at = (days) => new Date(NOW + days * DAY);
    const dateOnly = (days) => at(days).toISOString().slice(0, 10);
    const notFuture = (ms) => new Date(Math.min(ms, NOW - 10 * 60 * 1000));
    // Vencimientos a las 23:59 (hora de Colombia/Perú, UTC-5)
    const dueDate = (days) => {
      const d = at(days);
      d.setUTCHours(4, 59, 0, 0);
      return d;
    };
    const ts = (d) => ({ created_at: d, updated_at: d });

    await sql.transaction(async (transaction) => {
      const insert = async (table, rows) =>
        rows.length ? queryInterface.bulkInsert(table, rows, { transaction, returning: true }) : [];
      const query = (text, replacements) => sql.query(text, { replacements, transaction });

      // ---------------- Usuarios ----------------
      const [roles] = await query('SELECT id, name FROM roles');
      const roleId = Object.fromEntries(roles.map((r) => [r.name, r.id]));
      const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

      const teachers = await insert(
        'users',
        TEACHERS.map((t, i) => ({
          first_name: t.firstName,
          last_name: t.lastName,
          email: t.email,
          bio: t.bio,
          password: hash,
          role_id: roleId.teacher,
          is_active: true,
          last_login_at: at(-between(0.1, 3)),
          ...ts(at(-150 + i * 2)),
        }))
      );

      // La mayoría lleva meses; 4 se registraron hace poco; los inactivos, hace tiempo
      const students = await insert(
        'users',
        STUDENTS.map(([first, last, active], i) => {
          const recent = active && i >= 18;
          return {
            first_name: first,
            last_name: last,
            email: studentEmail([first, last]),
            password: hash,
            role_id: roleId.student,
            is_active: active,
            last_login_at: i % 7 === 6 ? null : at(-between(0.05, active ? 6 : 60)),
            ...ts(at(recent ? -between(2, 20) : -between(125, 150))),
          };
        })
      );

      // Los usuarios base (seeder 1) parecen registrados hace meses, no el día de la instalación
      for (const [email, days] of [['admin@elearning.com', -175], ['docente@elearning.com', -172], ['estudiante@elearning.com', -165]]) {
        await query('UPDATE users SET created_at = :date WHERE email = :email AND created_at > :date', { email, date: at(days) });
      }

      const [baseUsers] = await query(
        `SELECT id, email, created_at FROM users WHERE email IN ('docente@elearning.com', 'estudiante@elearning.com')`
      );
      const userByEmail = Object.fromEntries([...baseUsers, ...teachers, ...students].map((u) => [u.email, u]));
      const carlos = userByEmail['estudiante@elearning.com'];

      // "Habilidad" de cada estudiante: determina notas y avance
      const ability = new Map(students.map((s) => [s.id, between(0.55, 0.97)]));
      ability.set(carlos.id, 0.86);
      const activeStudents = students.filter((s) => s.is_active);

      // ---------------- Categorías ----------------
      await queryInterface.bulkInsert(
        'categories',
        [{ name: 'Programación', description: 'Cursos de desarrollo de software' }, ...CATEGORIES].map((c) => ({
          ...c,
          ...ts(at(-160)),
        })),
        { transaction, ignoreDuplicates: true }
      );
      const [cats] = await query('SELECT id, name FROM categories');
      const categoryId = Object.fromEntries(cats.map((c) => [c.name, c.id]));

      // ---------------- Helpers de inscripción, progreso y entregas ----------------
      const enrollDate = (student, startMs) =>
        notFuture(Math.max(startMs - between(0, 5) * DAY, new Date(student.created_at).getTime() + between(0.2, 2) * DAY));

      /** Inserta inscripciones + progreso de clases. Devuelve [{ student, enrolledAt, dropped }] */
      const enroll = async ({ courseId, roster, lessons, startMs, endMs, progressFor, droppedIds = new Set() }) => {
        const elapsed = clamp((NOW - startMs) / (endMs - startMs), 0, 1);
        const total = lessons.length;
        const enrollRows = [];
        const progressRows = [];
        const result = [];

        for (const student of roster) {
          const enrolledAt = enrollDate(student, startMs);
          const dropped = droppedIds.has(student.id);
          let done = progressFor?.(student);
          if (done === undefined) done = clamp(elapsed * 1.7 * ability.get(student.id) + between(-0.15, 0.15), 0, 1);
          let k = Math.round(total * done);
          if (dropped) k = Math.min(k, 1);

          // Fechas de las clases completadas, repartidas desde la inscripción hasta hoy (o el fin del curso)
          const span = Math.max(Math.min(NOW, endMs) - enrolledAt.getTime(), HOUR);
          let last = enrolledAt;
          for (let i = 0; i < k; i++) {
            last = notFuture(enrolledAt.getTime() + span * ((i + between(0.3, 0.9)) / Math.max(k, 1)));
            progressRows.push({ user_id: student.id, lesson_id: lessons[i].id, completed: true, completed_at: last, ...ts(last) });
          }

          const completed = !dropped && total > 0 && k === total;
          enrollRows.push({
            user_id: student.id,
            course_id: courseId,
            status: dropped ? 'dropped' : completed ? 'completed' : 'active',
            progress: total ? round2((k * 100) / total) : 0,
            enrolled_at: enrolledAt,
            completed_at: completed ? last : null,
            ...ts(enrolledAt),
          });
          result.push({ student, enrolledAt, dropped });
        }
        await insert('enrollments', enrollRows);
        await insert('lesson_progress', progressRows);
        return result;
      };

      const isCorrectAnswer = (q, answer) => {
        if (q.type === 'short_answer') return [].concat(q.correct).some((c) => String(c).trim().toLowerCase() === answer.toLowerCase());
        return answer === q.correct;
      };
      const wrongAnswer = (q) => {
        if (q.type === 'multiple_choice') return (q.correct + 1) % q.options.length;
        if (q.type === 'true_false') return !q.correct;
        return 'No lo recuerdo';
      };
      const feedbackFor = (ratio) => pick(ratio >= 0.85 ? FEEDBACK.high : ratio >= 0.65 ? FEEDBACK.mid : FEEDBACK.low);

      /**
       * Genera entregas y notas de una actividad.
       *  - Vencida: entrega ~90 % (Carlos siempre); se califica según spec.graded (1 por defecto).
       *  - Por vencer: entrega spec.submitRate (Carlos nunca, para que la vea pendiente).
       *  - Cuestionarios con preguntas: autocalificados (gradedBy = null).
       */
      const submissionsFor = (spec, activity, questions, members, teacherId) => {
        const due = dueDate(spec.due).getTime();
        const past = due < NOW;
        const quiz = questions.length > 0;
        const maxScore = Number(spec.maxScore);
        const out = [];

        for (const { student, enrolledAt, dropped } of members) {
          if (dropped) continue;
          const isCarlos = student.id === carlos.id;
          if (past ? !isCarlos && rand() > 0.9 : isCarlos || rand() >= (spec.submitRate ?? 0)) continue;

          const skill = ability.get(student.id);
          let late = false;
          let submittedAt = past ? new Date(due - between(0.1, 4) * DAY) : notFuture(NOW - between(0.1, 3) * DAY);
          if (past && spec.allowLate && !isCarlos && rand() < 0.2) {
            submittedAt = notFuture(due + between(0.2, 1.5) * DAY);
            late = true;
          }
          if (submittedAt < enrolledAt) continue; // se inscribió después

          const submission = { activity_id: activity.id, student_id: student.id, attempt: 1, submitted_at: submittedAt, content: null, answers: null };
          let grade = null;

          if (quiz) {
            const answers = {};
            let earned = 0;
            let totalPoints = 0;
            for (const q of questions) {
              const answer = rand() < skill ? (q.type === 'short_answer' ? [].concat(q.correct)[0] : q.correct) : wrongAnswer(q);
              answers[q.id] = answer;
              totalPoints += q.points;
              if (isCorrectAnswer(q, answer)) earned += q.points;
            }
            submission.answers = JSON.stringify(answers);
            submission.status = 'graded';
            grade = { score: round2((earned / totalPoints) * maxScore), feedback: null, graded_by_id: null, graded_at: submittedAt };
          } else {
            submission.content = pick(SUBMISSION_TEXTS);
            const gradeIt = past && rand() < (spec.graded ?? 1);
            if (gradeIt) {
              const ratio = clamp(skill + between(-0.12, 0.08), 0.35, 1);
              const score = Math.round(ratio * maxScore * 2) / 2;
              const gradedAt = notFuture(Math.max(due, submittedAt.getTime()) + between(0.5, 2.5) * DAY);
              grade = {
                score,
                feedback: rand() < 0.75 ? feedbackFor(score / maxScore) : null,
                graded_by_id: teacherId,
                graded_at: gradedAt,
              };
              submission.status = 'graded';
            } else {
              submission.status = late ? 'late' : 'submitted';
            }
          }
          Object.assign(submission, ts(submittedAt));
          if (grade) submission.updated_at = grade.graded_at;
          out.push({ submission, grade: grade && { activity_id: activity.id, student_id: student.id, ...grade, ...ts(grade.graded_at) } });
        }
        return out;
      };

      const insertSubmissions = async (items) => {
        const rows = await insert('submissions', items.map((i) => i.submission));
        const grades = items
          .map((item, idx) => item.grade && { ...item.grade, submission_id: rows[idx].id })
          .filter(Boolean);
        await insert('grades', grades);
        return { submissions: rows.length, grades: grades.length };
      };

      // ---------------- Cursos ----------------
      const totals = { courses: 0, lessons: 0, activities: 0, enrollments: 0, submissions: 0, grades: 0, threads: 0, posts: 0, announcements: 0 };
      const threadIds = [];

      for (const spec of COURSES) {
        const teacherId = userByEmail[spec.teacher].id;
        const startMs = at(spec.start).getTime();
        const endMs = at(spec.end).getTime();
        const createdAt = at(Math.min(spec.start - 10, -3));

        const [course] = await insert('courses', [
          {
            title: spec.title,
            slug: spec.slug,
            description: spec.description,
            teacher_id: teacherId,
            category_id: categoryId[spec.category] ?? null,
            status: spec.status,
            start_date: dateOnly(spec.start),
            end_date: dateOnly(spec.end),
            ...ts(createdAt),
          },
        ]);
        totals.courses++;

        // Unidades, clases y materiales
        const units = await insert(
          'units',
          spec.units.map((u, i) => ({ course_id: course.id, title: u.title, description: u.description ?? null, position: i + 1, ...ts(createdAt) }))
        );
        const lessonSpecs = spec.units.flatMap((u, ui) => u.lessons.map((l, li) => ({ ...l, unitId: units[ui].id, position: li + 1 })));
        const lessons = await insert(
          'lessons',
          lessonSpecs.map((l) => ({
            unit_id: l.unitId,
            title: l.title,
            content: l.content,
            duration_minutes: l.minutes,
            position: l.position,
            is_published: l.published !== false,
            ...ts(createdAt),
          }))
        );
        totals.lessons += lessons.length;
        await insert(
          'lesson_materials',
          lessonSpecs.flatMap((l, i) => (l.materials ?? []).map((m) => ({ lesson_id: lessons[i].id, ...m, ...ts(createdAt) })))
        );
        const publishedLessons = lessons.filter((l) => l.is_published);

        // Actividades y preguntas
        const activities = await insert(
          'activities',
          spec.activities.map((a) => ({
            course_id: course.id,
            unit_id: units[a.unit]?.id ?? null,
            title: a.title,
            description: a.description,
            type: a.type,
            max_score: a.maxScore,
            weight: a.weight,
            due_date: dueDate(a.due),
            allow_late: Boolean(a.allowLate),
            max_attempts: 1,
            is_published: spec.status !== 'draft',
            ...ts(createdAt),
          }))
        );
        totals.activities += activities.length;
        const questionSpecs = spec.activities.flatMap((a, ai) =>
          (a.questions ?? []).map((q, qi) => ({ ...q, points: q.points ?? 1, activityIndex: ai, position: qi + 1 }))
        );
        const questionRows = await insert(
          'questions',
          questionSpecs.map((q) => ({
            activity_id: activities[q.activityIndex].id,
            statement: q.statement,
            type: q.type,
            options: q.options ? JSON.stringify(q.options) : null,
            correct_answer: JSON.stringify(q.correct),
            points: q.points,
            position: q.position,
            ...ts(createdAt),
          }))
        );
        const questionsByActivity = new Map();
        questionSpecs.forEach((q, i) => {
          const list = questionsByActivity.get(q.activityIndex) ?? [];
          list.push({ ...q, id: questionRows[i].id });
          questionsByActivity.set(q.activityIndex, list);
        });

        // Inscripciones (solo estudiantes ya registrados a mitad del curso)
        const midMs = startMs + (endMs - startMs) / 2;
        const pool = activeStudents.filter((s) => new Date(s.created_at).getTime() < midMs);
        const others = shuffle(pool).slice(0, spec.students);
        const roster = spec.carlos ? [carlos, ...others] : others;
        const droppedIds = new Set(others.slice(others.length - (spec.dropped ?? 0)).map((s) => s.id));
        const members = roster.length
          ? await enroll({
              courseId: course.id,
              roster,
              lessons: publishedLessons,
              startMs,
              endMs,
              droppedIds,
              progressFor: (s) => (spec.allCompleted ? 1 : s.id === carlos.id ? spec.carlos.progress : undefined),
            })
          : [];
        totals.enrollments += members.length;

        // Entregas y notas
        const items = spec.activities.flatMap((a, ai) =>
          submissionsFor(a, activities[ai], questionsByActivity.get(ai) ?? [], members, teacherId)
        );
        const counts = await insertSubmissions(items);
        totals.submissions += counts.submissions;
        totals.grades += counts.grades;

        // Anuncios
        const announcements = await insert(
          'announcements',
          spec.announcements.map((a) => ({
            course_id: course.id,
            author_id: teacherId,
            title: a.title,
            content: a.content,
            ...ts(notFuture(at(-a.ago).getTime() + between(-3, 3) * HOUR)),
          }))
        );
        totals.announcements += announcements.length;

        // Foros, hilos y mensajes
        const author = (who) => {
          if (who === 'T') return teacherId;
          if (who === 'C') return spec.carlos ? carlos.id : others[0].id;
          return others[who % others.length].id;
        };
        const forums = await insert(
          'forums',
          spec.forums.map((f) => ({ course_id: course.id, title: f.title, description: f.description, is_locked: false, ...ts(at(spec.start)) }))
        );
        for (const [fi, forumSpec] of spec.forums.entries()) {
          const threadSpecs = forumSpec.threads.map((t) => ({ ...t, createdAt: notFuture(at(-t.ago).getTime() + between(-4, 4) * HOUR) }));
          const threads = await insert(
            'forum_threads',
            threadSpecs.map((t) => ({
              forum_id: forums[fi].id,
              author_id: author(t.author),
              title: t.title,
              content: t.content,
              is_pinned: Boolean(t.pinned),
              is_locked: false,
              views: Math.round(between(15, 60) + (t.posts?.length ?? 0) * between(5, 15)),
              last_activity_at: t.createdAt,
              ...ts(t.createdAt),
            }))
          );
          threadIds.push(...threads.map((t) => t.id));
          totals.threads += threads.length;

          // Primero los mensajes de primer nivel; luego las respuestas (necesitan parent_id)
          const topSpecs = threadSpecs.flatMap((t, ti) => {
            let time = t.createdAt.getTime();
            return (t.posts ?? []).map((p) => {
              time += between(1.5, 18) * HOUR;
              return { ...p, threadId: threads[ti].id, createdAt: notFuture(time) };
            });
          });
          const tops = await insert(
            'forum_posts',
            topSpecs.map((p) => ({ thread_id: p.threadId, author_id: author(p.author), content: p.content, is_deleted: false, ...ts(p.createdAt) }))
          );
          const replies = topSpecs.flatMap((p, pi) => {
            let time = p.createdAt.getTime();
            return (p.replies ?? []).map((r) => {
              time += between(0.5, 8) * HOUR;
              const d = notFuture(time);
              return { thread_id: p.threadId, parent_id: tops[pi].id, author_id: author(r.author), content: r.content, is_deleted: false, ...ts(d) };
            });
          });
          await insert('forum_posts', replies);
          totals.posts += tops.length + replies.length;
        }
      }

      if (threadIds.length) {
        await query(
          `UPDATE forum_threads t
           SET last_activity_at = COALESCE((SELECT MAX(p.created_at) FROM forum_posts p WHERE p.thread_id = t.id), t.created_at)
           WHERE t.id IN (:ids)`,
          { ids: threadIds }
        );
      }

      // ---------------- Curso del seeder anterior: fechas actuales y más alumnos ----------------
      const [[intro]] = await query('SELECT id, teacher_id FROM courses WHERE slug = :slug', { slug: INTRO_SLUG });
      if (intro) {
        await query('UPDATE courses SET start_date = :start, end_date = :end, updated_at = NOW() WHERE id = :id', {
          id: intro.id,
          start: dateOnly(-35),
          end: dateOnly(55),
        });
        // El anuncio y la inscripción originales, coherentes con las nuevas fechas
        await query(
          `UPDATE announcements SET content = :content, created_at = :date, updated_at = :date
           WHERE course_id = :id AND title = '¡Bienvenidos!'`,
          {
            id: intro.id,
            date: at(-35),
            content: '¡Bienvenidos a **Introducción a JavaScript**! 🚀\n\nRecorran la Unidad 1 a su ritmo y no olviden responder el cuestionario antes de la fecha límite.',
          }
        );
        await query('UPDATE enrollments SET enrolled_at = :date, created_at = :date WHERE course_id = :id AND user_id = :userId', {
          id: intro.id,
          userId: carlos.id,
          date: at(-33),
        });
        // Enlaces de ejemplo (example.com) por recursos reales
        await query(
          `UPDATE lessons SET video_url = NULL WHERE video_url LIKE 'https://example.com/%'
             AND unit_id IN (SELECT id FROM units WHERE course_id = :id)`,
          { id: intro.id }
        );
        await query(
          `UPDATE lesson_materials SET title = 'Guía de variables (MDN)', type = 'link',
             url = 'https://developer.mozilla.org/es/docs/Learn_web_development/Core/Scripting/Variables'
           WHERE url = 'https://example.com/guia-variables.pdf'`
        );

        const [introLessons] = await query(
          `SELECT l.id FROM lessons l JOIN units u ON u.id = l.unit_id
           WHERE u.course_id = :id AND l.is_published ORDER BY u.position, l.position`,
          { id: intro.id }
        );
        const newcomers = shuffle(activeStudents).slice(0, 10);
        const members = await enroll({
          courseId: intro.id,
          roster: newcomers,
          lessons: introLessons,
          startMs: at(-35).getTime(),
          endMs: at(55).getTime(),
        });
        totals.enrollments += members.length;

        // Algunos ya respondieron el cuestionario (vence más adelante)
        const [introActivities] = await query('SELECT * FROM activities WHERE course_id = :id AND type = :type', { id: intro.id, type: 'quiz' });
        for (const activity of introActivities) {
          const [qs] = await query('SELECT id, type, options, correct_answer, points FROM questions WHERE activity_id = :id ORDER BY position', { id: activity.id });
          const questions = qs.map((q) => ({ id: q.id, type: q.type, options: q.options, correct: q.correct_answer, points: Number(q.points) }));
          const daysToDue = (new Date(activity.due_date).getTime() - NOW) / DAY;
          const spec = { due: daysToDue, maxScore: activity.max_score, submitRate: 0.6 };
          const counts = await insertSubmissions(submissionsFor(spec, activity, questions, members, intro.teacher_id));
          totals.submissions += counts.submissions;
          totals.grades += counts.grades;
        }
      }

      console.log(
        `Demo: ${teachers.length} docentes, ${students.length} estudiantes, ${totals.courses} cursos, ${totals.lessons} clases, ` +
          `${totals.activities} actividades, ${totals.enrollments} inscripciones, ${totals.submissions} entregas, ${totals.grades} notas, ` +
          `${totals.announcements} anuncios, ${totals.threads} hilos y ${totals.posts} mensajes`
      );
    });
  },

  async down(queryInterface, Sequelize) {
    const { Op } = Sequelize;
    // Primero los cursos (teacher_id es RESTRICT); CASCADE borra su contenido
    await queryInterface.bulkDelete('courses', { slug: { [Op.in]: COURSES.map((c) => c.slug) } });
    // Al borrar usuarios se borran sus inscripciones, entregas, notas y mensajes
    await queryInterface.bulkDelete('users', {
      email: { [Op.in]: [...TEACHERS.map((t) => t.email), ...STUDENTS.map(studentEmail)] },
    });
    await queryInterface.bulkDelete('categories', { name: { [Op.in]: CATEGORIES.map((c) => c.name) } });
  },
};
