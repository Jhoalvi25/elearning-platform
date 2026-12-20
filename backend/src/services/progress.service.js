const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');

/**
 * Recalcula el progreso (%) de las inscripciones de un curso a partir de las
 * clases PUBLICADAS completadas. Si llega al 100% la inscripción pasa a
 * "completed"; si baja (p.ej. se publica una clase nueva) vuelve a "active".
 * Las inscripciones "dropped" conservan su estado.
 *
 * Llamarlo cuando: se completa/desmarca una clase, o se crea, borra,
 * publica o despublica una clase del curso.
 */
const recalcCourseProgress = async (courseId, { userId, transaction } = {}) => {
  await sequelize.query(
    `
    WITH total AS (
      SELECT COUNT(*)::numeric AS n
      FROM lessons l JOIN units u ON u.id = l.unit_id
      WHERE u.course_id = :courseId AND l.is_published
    ),
    done AS (
      SELECT lp.user_id, COUNT(*)::numeric AS n
      FROM lesson_progress lp
      JOIN lessons l ON l.id = lp.lesson_id
      JOIN units u ON u.id = l.unit_id
      WHERE u.course_id = :courseId AND l.is_published AND lp.completed
      GROUP BY lp.user_id
    ),
    calc AS (
      SELECT e.id,
             t.n AS total,
             COALESCE(d.n, 0) AS done
      FROM enrollments e
      CROSS JOIN total t
      LEFT JOIN done d ON d.user_id = e.user_id
      WHERE e.course_id = :courseId ${userId ? 'AND e.user_id = :userId' : ''}
    )
    UPDATE enrollments e SET
      progress = CASE WHEN c.total = 0 THEN 0 ELSE ROUND(c.done * 100 / c.total, 2) END,
      status = CASE
        WHEN e.status = 'dropped' THEN e.status
        WHEN c.total > 0 AND c.done >= c.total THEN 'completed'
        ELSE 'active'
      END,
      completed_at = CASE
        WHEN e.status <> 'dropped' AND c.total > 0 AND c.done >= c.total THEN COALESCE(e.completed_at, NOW())
        ELSE NULL
      END,
      updated_at = NOW()
    FROM calc c
    WHERE e.id = c.id
    `,
    { replacements: { courseId, userId }, type: QueryTypes.UPDATE, transaction }
  );
};

module.exports = { recalcCourseProgress };
