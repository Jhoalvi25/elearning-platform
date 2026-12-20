import { Link, NavLink } from 'react-router';
import { ArrowLeft, BookOpen, Megaphone, MessagesSquare, Settings, Trophy } from 'lucide-react';

/**
 * Navegación entre las secciones de un curso (para quien tiene acceso).
 * compact: muestra también el título del curso (páginas internas).
 */
export function CourseNav({ course }) {
  const base = `/courses/${course.slug}`;
  const { canManage, isEnrolled } = course.access ?? {};
  const items = [
    { to: base, label: 'Curso', icon: BookOpen, end: true },
    { to: `${base}/announcements`, label: 'Anuncios', icon: Megaphone },
    { to: `${base}/forums`, label: 'Foros', icon: MessagesSquare },
    ...(isEnrolled ? [{ to: `${base}/grades`, label: 'Calificaciones', icon: Trophy }] : []),
    ...(canManage ? [{ to: `/manage/courses/${course.id}`, label: 'Gestionar', icon: Settings }] : []),
  ];
  return (
    <nav className="-mb-px flex gap-6 overflow-x-auto border-b border-slate-200" aria-label="Secciones del curso">
      {items.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          className={({ isActive }) =>
            `flex items-center gap-2 whitespace-nowrap border-b-2 px-1 py-3 text-sm font-medium transition ${
              isActive ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700'
            }`
          }
        >
          <Icon className="size-4" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

// Cabecera de las páginas internas de un curso: título + navegación
export default function CourseHeader({ course, backTo, backLabel }) {
  return (
    <div className="mb-6">
      {backTo && (
        <Link to={backTo} className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700">
          <ArrowLeft className="size-4" /> {backLabel}
        </Link>
      )}
      <p className="text-sm font-medium text-indigo-600">{course.category?.name ?? 'Curso'}</p>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight text-slate-900">{course.title}</h1>
      <CourseNav course={course} />
    </div>
  );
}
