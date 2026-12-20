const { Activity, Grade } = require('../models');
const ApiError = require('../utils/ApiError');

const round2 = (n) => Math.round(n * 100) / 100;
const normalize = (s) => String(s).trim().toLowerCase().replace(/\s+/g, ' ');

// ---------------------------------------------------------------------------
// Preguntas
// ---------------------------------------------------------------------------

/**
 * Valida que la pregunta sea coherente con su tipo:
 *  - multiple_choice: options = ["a","b",...] (>=2), correctAnswer = índice
 *  - true_false:      correctAnswer = true | false
 *  - short_answer:    correctAnswer = "texto" | ["texto", "alternativa"]
 *  - essay:           sin respuesta correcta (corrección manual)
 */
const assertValidQuestion = ({ type, options, correctAnswer }) => {
  const fail = (msg) => {
    throw ApiError.badRequest(msg);
  };

  switch (type) {
    case 'multiple_choice':
      if (!Array.isArray(options) || options.length < 2 || !options.every((o) => typeof o === 'string' && o.trim())) {
        fail('Opción múltiple requiere "options" con al menos 2 textos');
      }
      if (!Number.isInteger(correctAnswer) || correctAnswer < 0 || correctAnswer >= options.length) {
        fail('"correctAnswer" debe ser el índice (0, 1, 2...) de la opción correcta');
      }
      break;
    case 'true_false':
      if (typeof correctAnswer !== 'boolean') fail('Verdadero/falso requiere "correctAnswer" true o false');
      break;
    case 'short_answer': {
      const accepted = Array.isArray(correctAnswer) ? correctAnswer : [correctAnswer];
      if (!accepted.length || !accepted.every((a) => typeof a === 'string' && a.trim())) {
        fail('Respuesta corta requiere "correctAnswer" como texto o lista de textos aceptados');
      }
      break;
    }
    case 'essay':
      break;
    default:
      fail('Tipo de pregunta inválido');
  }
};

// Valida el formato de las respuestas enviadas por el estudiante
const assertValidAnswers = (questions, answers) => {
  if (answers === null || typeof answers !== 'object' || Array.isArray(answers)) {
    throw ApiError.badRequest('"answers" debe ser un objeto { "<idPregunta>": respuesta }');
  }
  const byId = new Map(questions.map((q) => [String(q.id), q]));
  for (const [qid, answer] of Object.entries(answers)) {
    const q = byId.get(qid);
    if (!q) throw ApiError.badRequest(`La pregunta ${qid} no pertenece a esta actividad`);
    if (answer === null) continue;
    const ok =
      (q.type === 'multiple_choice' && Number.isInteger(answer)) ||
      (q.type === 'true_false' && typeof answer === 'boolean') ||
      (['short_answer', 'essay'].includes(q.type) && typeof answer === 'string');
    if (!ok) throw ApiError.badRequest(`Respuesta con formato inválido para la pregunta ${qid}`);
  }
};

const isCorrect = (q, answer) => {
  if (answer === undefined || answer === null) return false;
  switch (q.type) {
    case 'multiple_choice':
      return answer === q.correctAnswer;
    case 'true_false':
      return answer === q.correctAnswer;
    case 'short_answer': {
      const accepted = Array.isArray(q.correctAnswer) ? q.correctAnswer : [q.correctAnswer];
      return accepted.map(normalize).includes(normalize(answer));
    }
    default:
      return null; // essay: manual
  }
};

/**
 * Corrige automáticamente un cuestionario.
 * Devuelve la nota escalada a maxScore. Si hay preguntas de desarrollo,
 * needsManualReview = true y la nota es solo la parte automática.
 */
const autoGrade = (activity, questions, answers = {}) => {
  let earned = 0;
  let totalPoints = 0;
  let needsManualReview = false;

  const results = questions.map((q) => {
    const points = Number(q.points);
    totalPoints += points;
    const correct = isCorrect(q, answers[q.id]);
    if (correct === null) needsManualReview = true;
    const got = correct ? points : 0;
    earned += got;
    return { questionId: q.id, type: q.type, correct, points, earned: got };
  });

  const maxScore = Number(activity.maxScore);
  const score = totalPoints > 0 ? round2((earned / totalPoints) * maxScore) : 0;
  return { score, earned, totalPoints, needsManualReview, results };
};

// ---------------------------------------------------------------------------
// Nota del curso
// ---------------------------------------------------------------------------

/**
 * Calcula las notas de un curso para una lista de estudiantes.
 *  - finalGrade (0-100): media ponderada por "weight"; lo no calificado cuenta 0.
 *  - currentAverage (0-100): media ponderada solo de lo ya calificado.
 * Si ninguna actividad tiene peso, se usa la media simple.
 */
const computeCourseGrades = async (courseId, studentIds) => {
  const activities = await Activity.findAll({
    where: { courseId, isPublished: true },
    attributes: ['id', 'title', 'type', 'maxScore', 'weight', 'dueDate'],
    order: [['dueDate', 'ASC NULLS LAST'], ['id', 'ASC']],
  });

  const grades = studentIds.length
    ? await Grade.findAll({ where: { activityId: activities.map((a) => a.id), studentId: studentIds } })
    : [];
  const gradeMap = new Map(grades.map((g) => [`${g.activityId}:${g.studentId}`, g]));

  const totalWeight = activities.reduce((sum, a) => sum + Number(a.weight), 0);
  const useWeights = totalWeight > 0;

  const students = studentIds.map((studentId) => {
    let weightedSum = 0;
    let gradedWeight = 0;
    let pctSum = 0;
    let gradedCount = 0;

    const items = activities.map((a) => {
      const g = gradeMap.get(`${a.id}:${studentId}`);
      const maxScore = Number(a.maxScore);
      const weight = useWeights ? Number(a.weight) : 1;
      const percentage = g && maxScore > 0 ? round2((Number(g.score) / maxScore) * 100) : null;

      if (percentage !== null) {
        weightedSum += percentage * weight;
        gradedWeight += weight;
        pctSum += percentage;
        gradedCount += 1;
      }
      return {
        activityId: a.id,
        score: g ? Number(g.score) : null,
        maxScore,
        percentage,
        feedback: g?.feedback ?? null,
        gradedAt: g?.gradedAt ?? null,
      };
    });

    const denominator = useWeights ? totalWeight : activities.length;
    return {
      studentId,
      items,
      gradedCount,
      finalGrade: denominator > 0 ? round2(weightedSum / denominator) : null,
      currentAverage: gradedWeight > 0 ? round2(weightedSum / gradedWeight) : null,
    };
  });

  return {
    activities: activities.map((a) => ({
      id: a.id,
      title: a.title,
      type: a.type,
      maxScore: Number(a.maxScore),
      weight: Number(a.weight),
      dueDate: a.dueDate,
    })),
    totalWeight,
    students,
  };
};

module.exports = { assertValidQuestion, assertValidAnswers, autoGrade, computeCourseGrades, round2 };
