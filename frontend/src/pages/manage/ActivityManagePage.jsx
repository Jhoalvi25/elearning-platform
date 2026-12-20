import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, Eye, EyeOff, FileQuestion, Inbox, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { activitiesApi } from '../../api/activities';
import { activityKeys, useInvalidateActivities } from '../../hooks/useActivityQueries';
import { ACTIVITY_TYPES, dueLabel, formatDateTime, formatNumber, hasQuestions } from '../../lib/activities';
import PageHeader from '../../components/PageHeader';
import Markdown from '../../components/Markdown';
import Tabs from '../../components/ui/Tabs';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import QueryError from '../../components/ui/QueryError';
import ActivityFormModal from './ActivityFormModal';
import SubmissionsRoster from './SubmissionsRoster';
import QuestionsEditor from './QuestionsEditor';

export default function ActivityManagePage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [editing, setEditing] = useState(false);
  const invalidate = useInvalidateActivities();

  const activity = useQuery({ queryKey: activityKeys.detail(id), queryFn: () => activitiesApi.get(id) });
  const roster = useQuery({ queryKey: activityKeys.roster(id), queryFn: () => activitiesApi.roster(id) });
  const courseId = activity.data?.course.id;
  // Para avisar del peso disponible al editar
  const siblings = useQuery({ queryKey: activityKeys.list(courseId), queryFn: () => activitiesApi.list(courseId), enabled: Boolean(courseId) });

  const publish = useMutation({
    mutationFn: (isPublished) => activitiesApi.update(id, { isPublished }),
    onSuccess: async (a) => {
      await invalidate();
      toast.success(a.isPublished ? 'Actividad publicada' : 'Actividad oculta a los estudiantes');
    },
    onError: (err) => toast.error(err.message, { duration: 8000 }),
  });

  if (activity.isPending) return <Spinner className="py-24" />;
  if (activity.error) return <QueryError error={activity.error} onRetry={activity.refetch} />;

  const a = activity.data;
  const withQuestions = hasQuestions(a.type);
  const tabs = [
    { id: 'submissions', label: 'Entregas', icon: Inbox },
    ...(withQuestions ? [{ id: 'questions', label: `Preguntas (${a.questions.length})`, icon: FileQuestion }] : []),
  ];
  const tab = tabs.some((t) => t.id === searchParams.get('tab')) ? searchParams.get('tab') : 'submissions';
  const usedWeight = (siblings.data ?? []).filter((x) => x.id !== a.id).reduce((s, x) => s + Number(x.weight), 0);

  return (
    <div className="mx-auto max-w-5xl">
      <Link
        to={`/manage/courses/${a.course.id}?tab=activities`}
        className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700"
      >
        <ArrowLeft className="size-4" /> {a.course.title}
      </Link>
      <PageHeader
        title={a.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <Badge color="slate">{ACTIVITY_TYPES[a.type]?.label}</Badge>
            {a.isPublished ? <Badge color="green">Publicada</Badge> : <Badge color="amber">Borrador</Badge>}
            <span>
              {formatNumber(a.maxScore)} pts · peso {formatNumber(a.weight)}% · {a.maxAttempts} intento(s) ·{' '}
              {a.dueDate ? `${formatDateTime(a.dueDate)} (${dueLabel(a.dueDate).toLowerCase()})` : 'sin fecha límite'}
            </span>
          </span>
        }
        actions={
          <>
            <Button
              variant="secondary"
              icon={a.isPublished ? EyeOff : Eye}
              loading={publish.isPending}
              onClick={() => publish.mutate(!a.isPublished)}
            >
              {a.isPublished ? 'Despublicar' : 'Publicar'}
            </Button>
            <Button variant="secondary" icon={Pencil} onClick={() => setEditing(true)}>
              Editar
            </Button>
          </>
        }
      />

      {a.description && (
        <Card className="mb-6" title="Instrucciones">
          <Markdown>{a.description}</Markdown>
        </Card>
      )}

      <Tabs tabs={tabs} active={tab} onChange={(next) => setSearchParams({ tab: next }, { replace: true })} />

      {tab === 'submissions' &&
        (roster.isPending ? (
          <Spinner className="py-16" />
        ) : roster.error ? (
          <QueryError error={roster.error} onRetry={roster.refetch} />
        ) : (
          <SubmissionsRoster activity={a} roster={roster.data} />
        ))}
      {tab === 'questions' && <QuestionsEditor activity={a} locked={(roster.data?.summary.submitted ?? 0) > 0} />}

      <ActivityFormModal
        key={editing ? `edit-${a.updatedAt}` : 'closed'}
        open={editing}
        onClose={() => setEditing(false)}
        courseId={a.course.id}
        activity={a}
        usedWeight={usedWeight}
      />
    </div>
  );
}
