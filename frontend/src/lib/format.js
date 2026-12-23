export const ROLE_LABELS = { admin: 'Administrador', teacher: 'Docente', student: 'Estudiante' };

export const COURSE_STATUS = {
  draft: { label: 'Borrador', color: 'amber' },
  published: { label: 'Publicado', color: 'green' },
  archived: { label: 'Archivado', color: 'slate' },
};

export const fullName = (user) => (user ? `${user.firstName} ${user.lastName}` : '');

export const initials = (user) =>
  user ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() : '?';

const dateFormatter = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' });
export const formatDate = (value) => (value ? dateFormatter.format(new Date(value)) : '—');

const relative = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
const UNITS = [
  ['year', 31536000],
  ['month', 2592000],
  ['week', 604800],
  ['day', 86400],
  ['hour', 3600],
  ['minute', 60],
];
// "hace 3 horas", "ayer"...
export const timeAgo = (value) => {
  const seconds = (new Date(value).getTime() - Date.now()) / 1000;
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return 'justo ahora';
};

export const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
};

// 95 -> "1 h 35 min"
export const formatDuration = (minutes) => {
  if (!minutes) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return [h && `${h} h`, m && `${m} min`].filter(Boolean).join(' ');
};

export const formatBytes = (bytes) => {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
};

// Recorre el temario en orden: [{ ...lesson, unitTitle }]
export const flattenLessons = (units = []) =>
  units.flatMap((u) => (u.lessons ?? []).map((l) => ({ ...l, unitId: u.id, unitTitle: u.title })));

// "2027-01-10" -> fecha local sin desfase de zona horaria
export const formatDay = (value) => (value ? formatDate(`${value}T12:00:00`) : '—');

// Texto plano a partir de Markdown, para vistas previas de una o dos líneas
export const stripMarkdown = (md = '') =>
  md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/(\*\*|__|~~|`)(?=\S)(.+?)(?<=\S)\1/g, '$2')
    .replace(/(^|[^\w*])([*_])(?=\S)(.+?)(?<=\S)\2(?!\w)/g, '$1$3')
    .replace(/\s+/g, ' ')
    .trim();
