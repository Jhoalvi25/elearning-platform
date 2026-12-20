import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ClipboardList, Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { activitiesApi } from '../../api/activities';
import { activityKeys, useInvalidateActivities } from '../../hooks/useActivityQueries';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import { ACTIVITY_TYPES, formatDateTime, formatNumber, hasQuestions } from '../../lib/activities';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';
import ActivityFormModal from './ActivityFormModal';

const sumWeights = (list, exceptId) => list.filter((a) => a.id !== exceptId).reduce((s, a) => s + Number(a.weight), 0);

function IconButton({ icon: Icon, label, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-1.5 text-slate-400 transition disabled:opacity-30 ${danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-slate-100 hover:text-slate-700'}`}
    >
      <Icon className="size-4" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

// Pestaña "Actividades" del editor de cursos
export default function CourseActivitiesManager({ course }) {
  const { role } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const invalidate = useInvalidateActivities();
  const [modal, setModal] = useState(null); // { activity? }

  const { data: activities, isPending, error, refetch } = useQuery({
    queryKey: activityKeys.list(course.id),
    queryFn: () => activitiesApi.list(course.id),
  });

  const run = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(err.message, { duration: 8000 }),
  });

  const togglePublish = (a) =>
    run.mutate(async () => {
      await activitiesApi.update(a.id, { isPublished: !a.isPublished });
      toast.success(a.isPublished ? 'Actividad oculta a los estudiantes' : 'Actividad publicada');
    });

  const remove = async (a) => {
    const withSubs = a.stats.studentsSubmitted > 0;
    if (withSubs && role !== 'admin') {
      toast.error('Esta actividad ya tiene entregas: despublícala en lugar de eliminarla.');
      return;
    }
    const ok = await confirm({
      title: `¿Eliminar "${a.title}"?`,
      description: withSubs
        ? `Tiene entregas de ${a.stats.studentsSubmitted} estudiante(s). Como administrador puedes forzar el borrado: se eliminarán entregas, archivos y notas.`
        : 'Se eliminarán también sus preguntas.',
      confirmText: withSubs ? 'Eliminar todo' : 'Eliminar',
      danger: true,
    });
    if (ok) run.mutate(async () => (await activitiesApi.remove(a.id, { force: withSubs }), toast.success('Actividad eliminada')));
  };

  if (isPending) return <Spinner className="py-16" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;

  const used = sumWeights(activities);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Pesos asignados: <strong className={used > 100 ? 'text-red-600' : 'text-slate-900'}>{formatNumber(used)}%</strong> de 100%.
          {used === 0 && activities.length > 0 && ' Sin pesos, la nota final es la media simple.'}
        </p>
        <Button icon={Plus} onClick={() => setModal({})}>
          Nueva actividad
        </Button>
      </div>

      <Card padded={false}>
        {activities.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Sin actividades"
            description="Crea tareas, cuestionarios con corrección automática, exámenes o proyectos."
            action={
              <Button icon={Plus} onClick={() => setModal({})}>
                Crear la primera
              </Button>
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {activities.map((a) => {
              const Icon = ACTIVITY_TYPES[a.type]?.icon ?? ClipboardList;
              const { stats } = a;
              return (
                <li key={a.id} className="flex items-center gap-4 px-5 py-4">
                  <div className="rounded-lg bg-slate-100 p-2">
                    <Icon className="size-5 text-slate-500" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/manage/activities/${a.id}`} className="truncate font-medium text-slate-900 hover:text-indigo-700">
                        {a.title}
                      </Link>
                      {a.isPublished ? <Badge color="green">Publicada</Badge> : <Badge color="amber">Borrador</Badge>}
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {ACTIVITY_TYPES[a.type]?.label} · {formatNumber(a.maxScore)} pts · peso {formatNumber(a.weight)}% ·{' '}
                      {a.dueDate ? `vence ${formatDateTime(a.dueDate)}` : 'sin fecha límite'}
                      {a.unit && ` · ${a.unit.title}`}
                    </p>
                  </div>
                  <div className="hidden text-right text-xs text-slate-500 sm:block">
                    <p>
                      <span className="font-semibold text-slate-900">{stats.studentsSubmitted}</span>/{stats.enrolledStudents} entregas
                    </p>
                    <p>
                      {stats.graded} calificadas{stats.averageScore !== null && ` · media ${formatNumber(stats.averageScore)}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center">
                    <IconButton
                      icon={a.isPublished ? EyeOff : Eye}
                      label={a.isPublished ? 'Despublicar' : 'Publicar'}
                      disabled={run.isPending}
                      onClick={() => togglePublish(a)}
                    />
                    <IconButton icon={Pencil} label="Editar actividad" onClick={() => setModal({ activity: a })} />
                    <IconButton icon={Trash2} label="Eliminar actividad" danger disabled={run.isPending} onClick={() => remove(a)} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <ActivityFormModal
        key={modal?.activity?.id ?? (modal ? 'new' : 'closed')}
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        courseId={course.id}
        activity={modal?.activity}
        usedWeight={sumWeights(activities, modal?.activity?.id)}
        onSaved={(saved, { created }) => {
          if (created && hasQuestions(saved.type)) navigate(`/manage/activities/${saved.id}?tab=questions`);
        }}
      />
    </div>
  );
}
