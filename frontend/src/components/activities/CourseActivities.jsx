import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight, ClipboardList } from 'lucide-react';
import { activitiesApi } from '../../api/activities';
import { activityKeys } from '../../hooks/useActivityQueries';
import { ACTIVITY_TYPES, STUDENT_STATUS, dueLabel, formatScore } from '../../lib/activities';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Spinner from '../ui/Spinner';
import EmptyState from '../ui/EmptyState';
import QueryError from '../ui/QueryError';

// Actividades de un curso desde el punto de vista del estudiante inscrito
export default function CourseActivities({ course }) {
  const { data, isPending, error, refetch } = useQuery({
    queryKey: activityKeys.list(course.id),
    queryFn: () => activitiesApi.list(course.id),
  });

  return (
    <Card
      title="Actividades"
      padded={false}
      action={
        <Link to={`/courses/${course.slug}/grades`} className="shrink-0 text-sm font-medium text-indigo-600 hover:text-indigo-700">
          Mis calificaciones
        </Link>
      }
    >
      {isPending && <Spinner className="py-8" />}
      {error && (
        <div className="p-5">
          <QueryError error={error} onRetry={refetch} />
        </div>
      )}
      {data?.length === 0 && <EmptyState icon={ClipboardList} title="Sin actividades" description="El docente aún no ha publicado actividades." />}
      {data?.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {data.map((a) => {
            const Icon = ACTIVITY_TYPES[a.type]?.icon ?? ClipboardList;
            const status = STUDENT_STATUS[a.myStatus];
            return (
              <li key={a.id}>
                <Link to={`/activities/${a.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                  <div className="rounded-lg bg-slate-100 p-2">
                    <Icon className="size-4 text-slate-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{a.title}</p>
                    <p className="text-xs text-slate-500">
                      {ACTIVITY_TYPES[a.type]?.label} ·{' '}
                      {a.grade ? `Nota: ${formatScore(a.grade.score, Number(a.maxScore))}` : dueLabel(a.dueDate)}
                    </p>
                  </div>
                  {status && <Badge color={status.color}>{status.label}</Badge>}
                  <ChevronRight className="size-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
