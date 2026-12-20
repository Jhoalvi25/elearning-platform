// Reglas de negocio de las actividades (fechas, intentos, estado del estudiante)

const ONLINE_QUESTION_TYPES = ['quiz', 'exam'];

const isAvailable = (activity, now = new Date()) =>
  !activity.availableFrom || new Date(activity.availableFrom) <= now;

const isPastDue = (activity, at = new Date()) => Boolean(activity.dueDate) && new Date(at) > new Date(activity.dueDate);

/**
 * ¿Puede el estudiante hacer una nueva entrega?
 * Devuelve { canSubmit, reason, code, isLate }.
 */
const submissionCheck = (activity, { attemptsUsed, questionsCount }, now = new Date()) => {
  const deny = (reason, code = 400) => ({ canSubmit: false, reason, code, isLate: false });

  if (!activity.isPublished) return deny('La actividad no está publicada', 404);
  if (ONLINE_QUESTION_TYPES.includes(activity.type) && questionsCount === 0) {
    return deny('Esta actividad no admite entregas en línea');
  }
  if (!isAvailable(activity, now)) return deny('La actividad aún no está disponible');
  if (attemptsUsed >= activity.maxAttempts) return deny('Has agotado tus intentos', 409);

  const late = isPastDue(activity, now);
  if (late && !activity.allowLate) return deny('La fecha de entrega ya pasó');

  return { canSubmit: true, reason: null, code: null, isLate: late };
};

// Se muestran al estudiante las respuestas correctas solo cuando ya no puede reintentar
const canRevealResults = (activity, attemptsUsed, now = new Date()) =>
  attemptsUsed >= activity.maxAttempts || isPastDue(activity, now);

// Estado de la actividad desde el punto de vista del estudiante
const studentStatus = (activity, { attemptsUsed, hasGrade }, now = new Date()) => {
  if (hasGrade) return 'graded';
  if (attemptsUsed > 0) return 'submitted';
  if (!isAvailable(activity, now)) return 'upcoming';
  if (isPastDue(activity, now)) return activity.allowLate ? 'late_allowed' : 'overdue';
  return 'pending';
};

module.exports = {
  ONLINE_QUESTION_TYPES,
  isAvailable,
  isPastDue,
  submissionCheck,
  canRevealResults,
  studentStatus,
};
