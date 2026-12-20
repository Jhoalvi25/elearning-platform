import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, CalendarClock, ChevronRight, Repeat, Scale, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import { activitiesApi, submissionsApi } from '../../api/activities';
import { activityKeys, useInvalidateActivities } from '../../hooks/useActivityQueries';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import {
  ACTIVITY_TYPES,
  STUDENT_STATUS,
  SUBMISSION_STATUS,
  dueLabel,
  formatDateTime,
  formatNumber,
  formatScore,
  hasQuestions,
  scoreColor,
} from '../../lib/activities';
import Markdown from '../../components/Markdown';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import QueryError from '../../components/ui/QueryError';
import QuizForm from '../../components/activities/QuizForm';
import WorkSubmissionForm from '../../components/activities/WorkSubmissionForm';
import SubmissionDetail from '../../components/activities/SubmissionDetail';

function Fact({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 size-5 shrink-0 text-slate-400" />
      <div>
        <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
        <p className="text-sm font-medium text-slate-900">{children}</p>
      </div>
    </div>
  );
}

function GradeCard({ grade, maxScore }) {
  const pct = maxScore > 0 ? (grade.score / maxScore) * 100 : null;
  return (
    <Card>
      <div className="flex items-start gap-4">
        <div className="rounded-xl bg-green-50 p-3">
          <Trophy className="size-6 text-green-600" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-500">Tu calificación</p>
          <p className={`text-3xl font-semibold ${scoreColor(pct)}`} data-testid="my-grade">
            {formatScore(grade.score, maxScore)}
          </p>
          <p className="text-xs text-slate-500">Calificada el {formatDateTime(grade.gradedAt)}</p>
          {grade.feedback && (
            <div className="mt-3 rounded-lg bg-slate-50 p-3">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-slate-500">Comentarios del docente</p>
              <p className="whitespace-pre-wrap text-sm text-slate-800">{grade.feedback}</p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

export default function ActivityPage() {
  const { id } = useParams();
  const { role } = useAuth();
  const confirm = useConfirm();
  const invalidate = useInvalidateActivities();
  const [openSubmission, setOpenSubmission] = useState(null);

  const { data: a, isPending, error, refetch } = useQuery({
    queryKey: activityKeys.detail(id),
    queryFn: () => activitiesApi.get(id),
    enabled: role === 'student',
  });

  const submit = useMutation({
    mutationFn: (payload) => submissionsApi.submit(id, payload),
    onSuccess: async (result) => {
      await invalidate();
      const auto = result.autoGrade;
      if (auto && !auto.needsManualReview) toast.success(`Entregado. Nota automática: ${formatNumber(auto.score)} / ${formatNumber(auto.maxScore)}`);
      else toast.success('¡Entrega enviada!');
      if (auto) setOpenSubmission(result.submission.id);
    },
    onError: (err) => toast.error(err.message),
  });

  // Docentes y admins gestionan la actividad desde su propia vista
  if (role !== 'student') return <Navigate to={`/manage/activities/${id}`} replace />;
  if (isPending) return <Spinner className="py-24" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;

  const type = ACTIVITY_TYPES[a.type];
  const status = STUDENT_STATUS[a.myStatus];
  const maxScore = Number(a.maxScore);
  const isQuiz = hasQuestions(a.type) && a.questions.length > 0;

  const onSubmit = async (payload, unanswered = 0) => {
    const lines = [
      unanswered > 0 && `Tienes ${unanswered} pregunta(s) sin responder.`,
      a.attemptsLeft <= 1 ? 'Es tu último intento: no podrás volver a entregar.' : `Te quedarán ${a.attemptsLeft - 1} intento(s).`,
    ].filter(Boolean);
    const ok = await confirm({ title: isQuiz ? '¿Enviar respuestas?' : '¿Enviar entrega?', description: lines.join(' '), confirmText: 'Enviar' });
    if (ok) submit.mutate(isQuiz ? { answers: payload } : payload);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to={`/courses/${a.course.id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700">
        <ArrowLeft className="size-4" /> {a.course.title}
      </Link>

      <header>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge color="slate">{type?.label}</Badge>
          {status && <Badge color={status.color}>{status.label}</Badge>}
          {a.unit && <span className="text-xs text-slate-500">· {a.unit.title}</span>}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{a.title}</h1>
      </header>

      <Card>
        <div className="grid gap-5 sm:grid-cols-3">
          <Fact icon={CalendarClock} label="Fecha límite">
            {a.dueDate ? formatDateTime(a.dueDate) : 'Sin fecha límite'}
            {a.dueDate && <span className="block text-xs font-normal text-slate-500">{dueLabel(a.dueDate)}</span>}
          </Fact>
          <Fact icon={Scale} label="Puntuación">
            {formatNumber(maxScore)} pts{Number(a.weight) > 0 && <span className="block text-xs font-normal text-slate-500">{formatNumber(a.weight)}% de la nota final</span>}
          </Fact>
          <Fact icon={Repeat} label="Intentos">
            {a.attemptsUsed} de {a.maxAttempts} usados
            {a.allowLate && <span className="block text-xs font-normal text-slate-500">Se admiten entregas tardías</span>}
          </Fact>
        </div>
      </Card>

      {a.grade && <GradeCard grade={a.grade} maxScore={maxScore} />}

      {a.description && (
        <Card title="Instrucciones">
          <Markdown>{a.description}</Markdown>
        </Card>
      )}

      {a.canSubmit ? (
        isQuiz ? (
          <section>
            <h2 className="mb-3 text-lg font-semibold text-slate-900">
              Preguntas <span className="text-sm font-normal text-slate-500">({a.questions.length})</span>
            </h2>
            <QuizForm key={a.attemptsUsed} questions={a.questions} submitting={submit.isPending} onSubmit={onSubmit} />
          </section>
        ) : (
          <Card title={a.attemptsUsed > 0 ? 'Nueva entrega' : 'Tu entrega'} description={a.myStatus === 'late_allowed' ? 'El plazo venció: tu entrega se marcará como tardía.' : undefined}>
            <WorkSubmissionForm key={a.attemptsUsed} submitting={submit.isPending} onSubmit={onSubmit} />
          </Card>
        )
      ) : (
        a.cannotSubmitReason && !a.grade && <Alert type="info">{a.cannotSubmitReason}</Alert>
      )}

      {a.mySubmissions.length > 0 && (
        <Card title="Mis entregas" padded={false}>
          <ul className="divide-y divide-slate-100">
            {a.mySubmissions.map((s) => {
              const st = SUBMISSION_STATUS[s.status];
              return (
                <li key={s.id}>
                  <button type="button" onClick={() => setOpenSubmission(s.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-slate-50">
                    <span className="text-sm font-medium text-slate-900">Intento {s.attempt}</span>
                    <span className="flex-1 text-sm text-slate-500">{formatDateTime(s.submittedAt)}</span>
                    {st && <Badge color={st.color}>{st.label}</Badge>}
                    <ChevronRight className="size-4 text-slate-400" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Modal open={Boolean(openSubmission)} onClose={() => setOpenSubmission(null)} title="Detalle de la entrega" size="lg">
        {openSubmission && <SubmissionDetail submissionId={openSubmission} />}
      </Modal>
    </div>
  );
}
