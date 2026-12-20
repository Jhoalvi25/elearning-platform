import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Download, ExternalLink, Loader2, MinusCircle, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { submissionsApi } from '../../api/activities';
import { activityKeys } from '../../hooks/useActivityQueries';
import { SUBMISSION_STATUS, formatDateTime, formatNumber } from '../../lib/activities';
import Badge from '../ui/Badge';
import Spinner from '../ui/Spinner';
import Alert from '../ui/Alert';
import QueryError from '../ui/QueryError';

const answerText = (q, answer) => {
  if (answer === undefined || answer === null || answer === '') return null;
  if (q.type === 'multiple_choice') return q.options?.[answer] ?? `Opción ${answer + 1}`;
  if (q.type === 'true_false') return answer ? 'Verdadero' : 'Falso';
  return String(answer);
};

const correctText = (q) => {
  if (q.correctAnswer === undefined || q.correctAnswer === null) return null;
  if (q.type === 'short_answer') return [q.correctAnswer].flat().join(' · ');
  return answerText(q, q.correctAnswer);
};

function ResultIcon({ result }) {
  if (!result) return null;
  if (result.correct === null) return <MinusCircle className="size-5 shrink-0 text-slate-400" title="Corrección manual" />;
  return result.correct ? (
    <CheckCircle2 className="size-5 shrink-0 text-green-600" title="Correcta" />
  ) : (
    <XCircle className="size-5 shrink-0 text-red-500" title="Incorrecta" />
  );
}

function AnswersReview({ submission }) {
  const results = new Map((submission.autoGrade?.results ?? []).map((r) => [r.questionId, r]));
  return (
    <ol className="space-y-3">
      {submission.questions.map((q, i) => {
        const r = results.get(q.id);
        const given = answerText(q, submission.answers?.[q.id]);
        const correct = correctText(q);
        return (
          <li key={q.id} className="rounded-lg p-4 ring-1 ring-slate-200">
            <div className="flex items-start gap-3">
              <span className="text-sm font-semibold text-slate-400">{i + 1}.</span>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="whitespace-pre-wrap text-sm font-medium text-slate-900">{q.statement}</p>
                <p className="text-sm">
                  <span className="text-slate-500">Respuesta: </span>
                  {given ? <span className="whitespace-pre-wrap text-slate-800">{given}</span> : <em className="text-slate-400">Sin responder</em>}
                </p>
                {correct && r && !r.correct && (
                  <p className="text-sm">
                    <span className="text-slate-500">Correcta: </span>
                    <span className="text-green-700">{correct}</span>
                  </p>
                )}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                <ResultIcon result={r} />
                <span className="text-xs text-slate-500">
                  {r ? `${formatNumber(r.earned)} / ` : ''}
                  {formatNumber(q.points)} pt
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

// Detalle de una entrega: texto, enlace, archivo y respuestas (con corrección si procede)
export default function SubmissionDetail({ submissionId }) {
  const [downloading, setDownloading] = useState(false);
  const { data: s, isPending, error, refetch } = useQuery({
    queryKey: activityKeys.submission(submissionId),
    queryFn: () => submissionsApi.get(submissionId),
  });

  const download = async () => {
    setDownloading(true);
    try {
      const { url } = await submissionsApi.download(submissionId);
      window.location.assign(url);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(false);
    }
  };

  if (isPending) return <Spinner className="py-10" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;

  const status = SUBMISSION_STATUS[s.status];
  const auto = s.autoGrade;
  const hasDetail = Boolean(auto?.results);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
        <span className="font-medium text-slate-900">Intento {s.attempt}</span>
        <span>· {formatDateTime(s.submittedAt)}</span>
        {status && <Badge color={status.color}>{status.label}</Badge>}
        {s.isLate && <Badge color="amber">Fuera de plazo</Badge>}
      </div>

      {s.content && <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-sm text-slate-800">{s.content}</p>}

      {(s.fileUrl || s.storagePath || s.fileName) && (
        <div className="flex flex-wrap gap-2">
          {s.fileName && (
            <button
              type="button"
              onClick={download}
              disabled={downloading}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
            >
              {downloading ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
              {s.fileName}
            </button>
          )}
          {s.fileUrl && (
            <a
              href={s.fileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex max-w-full items-center gap-2 truncate rounded-lg px-3 py-2 text-sm font-medium text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
            >
              <ExternalLink className="size-4 shrink-0" /> <span className="truncate">{s.fileUrl}</span>
            </a>
          )}
        </div>
      )}

      {auto && (
        <Alert type={auto.needsManualReview ? 'warning' : 'info'}>
          Corrección automática: {formatNumber(auto.earned)} de {formatNumber(auto.totalPoints)} puntos (nota {formatNumber(auto.score)} / {formatNumber(s.activity.maxScore)}).
          {auto.needsManualReview && ' Incluye preguntas de desarrollo que el docente debe calificar.'}
          {!hasDetail && ' El detalle por pregunta se mostrará cuando no te queden intentos o venza el plazo.'}
        </Alert>
      )}

      {s.questions?.length > 0 && <AnswersReview submission={s} />}
    </div>
  );
}
