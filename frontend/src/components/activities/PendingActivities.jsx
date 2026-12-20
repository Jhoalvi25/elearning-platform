import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CheckCheck, ClipboardList } from 'lucide-react';
import { activitiesApi } from '../../api/activities';
import { activityKeys } from '../../hooks/useActivityQueries';
import useAuth from '../../hooks/useAuth';
import { ACTIVITY_TYPES, dueLabel, isDueSoon, timeAgoShort } from '../../lib/activities';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import Spinner from '../ui/Spinner';
import EmptyState from '../ui/EmptyState';
import QueryError from '../ui/QueryError';

// Estudiante: próximas entregas · docente/admin: entregas por calificar
export default function PendingActivities() {
  const { role } = useAuth();
  const isStudent = role === 'student';
  const { data, isPending, error, refetch } = useQuery({ queryKey: activityKeys.pending, queryFn: activitiesApi.pending });

  return (
    <Card title={isStudent ? 'Próximas entregas' : 'Por calificar'} padded={false}>
      {isPending && <Spinner className="py-8" />}
      {error && (
        <div className="p-5">
          <QueryError error={error} onRetry={refetch} />
        </div>
      )}
      {data?.length === 0 && (
        <EmptyState
          icon={CheckCheck}
          title={isStudent ? '¡Todo al día!' : 'Nada pendiente'}
          description={isStudent ? 'No tienes actividades pendientes de entregar.' : 'No hay entregas esperando calificación.'}
        />
      )}
      {data?.length > 0 && (
        <ul className="divide-y divide-slate-100">
          {data.map((a) => {
            const Icon = ACTIVITY_TYPES[a.type]?.icon ?? ClipboardList;
            const urgent = isStudent && (a.myStatus === 'late_allowed' || isDueSoon(a.dueDate));
            return (
              <li key={a.id}>
                <Link to={isStudent ? `/activities/${a.id}` : `/manage/activities/${a.id}?tab=submissions`} className="flex gap-3 px-5 py-3 hover:bg-slate-50">
                  <Icon className="mt-0.5 size-4 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{a.title}</p>
                    <p className="truncate text-xs text-slate-500">{a.course.title}</p>
                    <p className={`mt-0.5 text-xs ${urgent ? 'font-medium text-red-600' : 'text-slate-500'}`}>
                      {isStudent ? dueLabel(a.dueDate) : `Primera entrega ${timeAgoShort(a.oldestSubmissionAt)}`}
                    </p>
                  </div>
                  {!isStudent && <Badge color="amber">{a.toGrade}</Badge>}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
