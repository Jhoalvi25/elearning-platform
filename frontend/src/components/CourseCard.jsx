import { Link } from 'react-router';
import { BookOpen, Users } from 'lucide-react';
import { COURSE_STATUS, fullName } from '../lib/format';
import Badge from './ui/Badge';
import ProgressBar from './ui/ProgressBar';

/**
 * Tarjeta de curso (enlace). Muestra:
 *  - progreso si viene "enrollment" (vista del estudiante)
 *  - estado y nº de alumnos si showStatus (vista del docente)
 */
export default function CourseCard({ course, to, showStatus = false, showStudents = showStatus }) {
  const status = COURSE_STATUS[course.status];
  return (
    <Link
      to={to}
      className="group flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:shadow-md hover:ring-indigo-200 focus-visible:outline-2 focus-visible:outline-indigo-600"
    >
      <div className="aspect-[16/7] bg-gradient-to-br from-indigo-500 to-violet-500">
        {course.thumbnailUrl ? (
          <img src={course.thumbnailUrl} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center">
            <BookOpen className="size-10 text-white/70" />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold leading-snug text-slate-900 group-hover:text-indigo-700">{course.title}</h3>
          {showStatus && status && <Badge color={status.color}>{status.label}</Badge>}
        </div>
        <p className="text-sm text-slate-500">
          {course.category?.name && <span>{course.category.name} · </span>}
          {fullName(course.teacher)}
        </p>
        <div className="mt-auto">
          {course.enrollment && <ProgressBar value={course.enrollment.progress} />}
          {showStudents && (
            <p className="flex items-center gap-1.5 text-sm text-slate-500">
              <Users className="size-4" /> {course.studentsCount ?? 0} estudiante(s)
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}
