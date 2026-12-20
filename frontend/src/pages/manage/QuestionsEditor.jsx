import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, CheckCircle2, FileQuestion, Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { questionsApi } from '../../api/activities';
import { useInvalidateActivities } from '../../hooks/useActivityQueries';
import useConfirm from '../../hooks/useConfirm';
import { QUESTION_TYPES, formatNumber } from '../../lib/activities';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import EmptyState from '../../components/ui/EmptyState';
import QuestionFormModal from './QuestionFormModal';

function CorrectAnswer({ q }) {
  if (q.type === 'multiple_choice') {
    return (
      <ul className="mt-2 space-y-1">
        {q.options.map((o, i) => (
          <li key={i} className={`flex items-center gap-2 text-sm ${i === q.correctAnswer ? 'font-medium text-green-700' : 'text-slate-600'}`}>
            {i === q.correctAnswer ? <CheckCircle2 className="size-4" /> : <span className="size-4 rounded-full ring-1 ring-slate-300" />}
            {o}
          </li>
        ))}
      </ul>
    );
  }
  if (q.type === 'true_false') return <p className="mt-2 text-sm text-green-700">Correcta: {q.correctAnswer ? 'Verdadero' : 'Falso'}</p>;
  if (q.type === 'short_answer') return <p className="mt-2 text-sm text-green-700">Aceptadas: {[q.correctAnswer].flat().join(' · ')}</p>;
  return <p className="mt-2 text-sm italic text-slate-500">Corrección manual</p>;
}

// Preguntas de un cuestionario/examen. "locked": ya hay entregas y no se pueden cambiar.
export default function QuestionsEditor({ activity, locked }) {
  const confirm = useConfirm();
  const invalidate = useInvalidateActivities();
  const [modal, setModal] = useState(null); // { question? }
  const questions = activity.questions;
  const totalPoints = questions.reduce((s, q) => s + Number(q.points), 0);

  const run = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: () => invalidate(),
    onError: (err) => {
      toast.error(err.message, { duration: 8000 });
      invalidate();
    },
  });

  const move = (index, dir) => {
    const next = [...questions];
    [next[index], next[index + dir]] = [next[index + dir], next[index]];
    const changes = next.map((q, i) => ({ id: q.id, position: i + 1, changed: q.position !== i + 1 })).filter((x) => x.changed);
    run.mutate(() => Promise.all(changes.map(({ id, position }) => questionsApi.update(id, { position }))));
  };

  const remove = async (q) => {
    const ok = await confirm({ title: '¿Eliminar la pregunta?', description: q.statement, confirmText: 'Eliminar', danger: true });
    if (ok) run.mutate(async () => (await questionsApi.remove(q.id), toast.success('Pregunta eliminada')));
  };

  return (
    <div className="space-y-4">
      {locked && (
        <Alert type="warning">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="size-4" /> Ya hay entregas: las preguntas no se pueden modificar para no alterar las notas.
          </span>
        </Alert>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          {questions.length} pregunta(s) · {formatNumber(totalPoints)} puntos. La nota se escala a {formatNumber(activity.maxScore)}.
        </p>
        {!locked && (
          <Button icon={Plus} onClick={() => setModal({})}>
            Añadir pregunta
          </Button>
        )}
      </div>

      {questions.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileQuestion}
            title="Sin preguntas"
            description={activity.type === 'exam' ? 'Sin preguntas, el examen se considera presencial: califícalo a mano en «Entregas».' : 'Añade al menos una pregunta para poder publicar el cuestionario.'}
          />
        </Card>
      ) : (
        <ol className="space-y-3">
          {questions.map((q, i) => (
            <li key={q.id} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <div className="flex items-start gap-3">
                <span className="text-sm font-semibold text-slate-400">{i + 1}.</span>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap text-sm font-medium text-slate-900">{q.statement}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {QUESTION_TYPES[q.type]} · {formatNumber(q.points)} pt
                  </p>
                  <CorrectAnswer q={q} />
                </div>
                {!locked && (
                  <div className="flex shrink-0 items-center">
                    {[
                      [ArrowUp, 'Subir pregunta', i === 0, () => move(i, -1)],
                      [ArrowDown, 'Bajar pregunta', i === questions.length - 1, () => move(i, 1)],
                      [Pencil, 'Editar pregunta', false, () => setModal({ question: q })],
                      [Trash2, 'Eliminar pregunta', false, () => remove(q)],
                    ].map(([Icon, label, disabled, onClick]) => (
                      <button
                        key={label}
                        type="button"
                        title={label}
                        disabled={disabled || run.isPending}
                        onClick={onClick}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                      >
                        <Icon className="size-4" />
                        <span className="sr-only">{label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      <QuestionFormModal
        key={modal?.question?.id ?? (modal ? 'new' : 'closed')}
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        activityId={activity.id}
        question={modal?.question}
      />
    </div>
  );
}
