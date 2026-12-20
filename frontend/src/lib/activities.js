import { ClipboardList, FileQuestion, FolderKanban, GraduationCap } from 'lucide-react';
import { timeAgo } from './format';

export const ACTIVITY_TYPES = {
  assignment: { label: 'Tarea', icon: ClipboardList },
  quiz: { label: 'Cuestionario', icon: FileQuestion },
  exam: { label: 'Examen', icon: GraduationCap },
  project: { label: 'Proyecto', icon: FolderKanban },
};
export const ACTIVITY_TYPE_OPTIONS = Object.entries(ACTIVITY_TYPES).map(([value, { label }]) => ({ value, label }));

// Actividades que se responden en línea con preguntas
export const hasQuestions = (type) => type === 'quiz' || type === 'exam';

// Estado de una actividad para el estudiante (calculado por el backend)
export const STUDENT_STATUS = {
  pending: { label: 'Pendiente', color: 'indigo' },
  late_allowed: { label: 'Vencida · se admite con retraso', color: 'amber' },
  overdue: { label: 'Vencida', color: 'red' },
  upcoming: { label: 'Próximamente', color: 'slate' },
  submitted: { label: 'Entregada', color: 'indigo' },
  graded: { label: 'Calificada', color: 'green' },
};

export const SUBMISSION_STATUS = {
  draft: { label: 'Borrador', color: 'slate' },
  submitted: { label: 'Entregada', color: 'indigo' },
  late: { label: 'Con retraso', color: 'amber' },
  graded: { label: 'Calificada', color: 'green' },
  returned: { label: 'Devuelta', color: 'slate' },
};

export const QUESTION_TYPES = {
  multiple_choice: 'Opción múltiple',
  true_false: 'Verdadero / falso',
  short_answer: 'Respuesta corta',
  essay: 'Desarrollo',
};
export const QUESTION_TYPE_OPTIONS = Object.entries(QUESTION_TYPES).map(([value, label]) => ({ value, label }));

const dateTimeFormatter = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const formatDateTime = (value) => (value ? dateTimeFormatter.format(new Date(value)) : '—');

// <input type="datetime-local"> trabaja en hora local sin zona: ISO <-> "YYYY-MM-DDTHH:mm"
export const toLocalInput = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
export const fromLocalInput = (value) => (value ? new Date(value).toISOString() : null);

// 8.5 -> "8,5" · null -> "—"
const numberFormatter = new Intl.NumberFormat('es', { maximumFractionDigits: 2 });
export const formatNumber = (n) => (n === null || n === undefined ? '—' : numberFormatter.format(Number(n)));
export const formatScore = (score, maxScore) => (score === null || score === undefined ? '—' : `${formatNumber(score)} / ${formatNumber(maxScore)}`);

// Color según el porcentaje obtenido (aprobado desde 60%)
export const scoreColor = (percentage) => {
  if (percentage === null || percentage === undefined) return 'text-slate-400';
  if (percentage >= 80) return 'text-green-700';
  if (percentage >= 60) return 'text-indigo-700';
  return 'text-red-600';
};

// "Vence en 3 días" / "Venció hace 2 horas"
const relative = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
export const dueLabel = (dueDate) => {
  if (!dueDate) return 'Sin fecha límite';
  const diff = new Date(dueDate).getTime() - Date.now();
  const abs = Math.abs(diff);
  const [unit, size] = abs >= 86400000 ? ['day', 86400000] : abs >= 3600000 ? ['hour', 3600000] : ['minute', 60000];
  const text = relative.format(Math.round(diff / size), unit);
  return diff >= 0 ? `Vence ${text}` : `Venció ${text}`;
};

// "hace 2 días"
export const timeAgoShort = (value) => (value ? timeAgo(value) : '');

// ¿Vence en menos de N horas (o ya venció)?
export const isDueSoon = (dueDate, hours = 48) => Boolean(dueDate) && new Date(dueDate).getTime() - Date.now() < hours * 3600 * 1000;
