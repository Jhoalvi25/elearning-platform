import { Link } from 'react-router';
import { CheckCircle2, Circle, EyeOff, Lock, PlayCircle } from 'lucide-react';
import { formatDuration } from '../lib/format';

/**
 * Temario: unidades con sus clases.
 *  - lessonHref(lesson): si se pasa, las clases son enlaces (usuario con acceso)
 *  - currentLessonId: resalta la clase abierta
 *  - completed: cada clase puede traer "completed" (estudiante inscrito)
 */
export default function Syllabus({ units, lessonHref, currentLessonId, compact = false }) {
  if (!units?.length) return <p className="px-1 py-4 text-sm text-slate-500">Este curso todavía no tiene contenido.</p>;

  return (
    <ol className="space-y-4">
      {units.map((unit, i) => (
        <li key={unit.id}>
          <p className={`font-semibold text-slate-900 ${compact ? 'px-2 text-xs uppercase tracking-wide text-slate-500' : 'text-sm'}`}>
            {compact ? `Unidad ${i + 1}` : unit.title}
          </p>
          {compact && <p className="px-2 text-sm font-medium text-slate-800">{unit.title}</p>}
          {!compact && unit.description && <p className="text-sm text-slate-500">{unit.description}</p>}
          <ul className="mt-2 space-y-0.5">
            {unit.lessons.length === 0 && <li className="px-2 py-1 text-sm text-slate-400">Sin clases</li>}
            {unit.lessons.map((lesson) => {
              const active = String(lesson.id) === String(currentLessonId);
              const Icon = lesson.completed ? CheckCircle2 : lessonHref ? (active ? PlayCircle : Circle) : Lock;
              const content = (
                <>
                  <Icon className={`size-4 shrink-0 ${lesson.completed ? 'text-green-500' : active ? 'text-indigo-600' : 'text-slate-300'}`} />
                  <span className="flex-1">{lesson.title}</span>
                  {!lesson.isPublished && <EyeOff className="size-3.5 text-amber-500" title="No publicada" />}
                  {lesson.durationMinutes > 0 && (
                    <span className="shrink-0 text-xs text-slate-400">{formatDuration(lesson.durationMinutes)}</span>
                  )}
                </>
              );
              const cls = `flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${
                active ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-600'
              }`;
              return (
                <li key={lesson.id}>
                  {lessonHref ? (
                    <Link to={lessonHref(lesson)} className={`${cls} ${active ? '' : 'hover:bg-slate-100'}`} aria-current={active ? 'page' : undefined}>
                      {content}
                    </Link>
                  ) : (
                    <div className={cls}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}
