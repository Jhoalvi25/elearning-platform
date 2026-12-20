import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { gradesApi, submissionsApi } from '../../api/activities';
import { activityKeys, useInvalidateActivities } from '../../hooks/useActivityQueries';
import useConfirm from '../../hooks/useConfirm';
import { formatNumber } from '../../lib/activities';
import { fullName } from '../../lib/format';
import Modal from '../../components/ui/Modal';
import Input, { Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import Avatar from '../../components/ui/Avatar';
import SubmissionDetail from '../../components/activities/SubmissionDetail';

// Contenido del modal para UN estudiante (se monta de nuevo al cambiar de estudiante)
function GradePanel({ activity, row, onDone, onNext }) {
  const confirm = useConfirm();
  const invalidate = useInvalidateActivities();
  const maxScore = Number(activity.maxScore);
  const latest = row.latestSubmission;
  const [submissionId, setSubmissionId] = useState(row.grade?.submissionId ?? latest?.id ?? null);
  const [score, setScore] = useState(row.grade ? String(row.grade.score) : '');
  const [feedback, setFeedback] = useState(row.grade?.feedback ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(null); // 'save' | 'next' | 'remove'

  // Misma clave que SubmissionDetail: comparte la caché (para sugerir la nota automática)
  const detail = useQuery({
    queryKey: activityKeys.submission(submissionId),
    queryFn: () => submissionsApi.get(submissionId),
    enabled: Boolean(submissionId),
  });
  const autoScore = detail.data?.autoGrade?.score;

  const save = async (andNext) => {
    const n = Number(score);
    if (score === '' || Number.isNaN(n) || n < 0) return setError('Introduce una nota válida');
    if (n > maxScore) return setError(`La nota no puede superar ${formatNumber(maxScore)}`);
    setError('');
    setSaving(andNext ? 'next' : 'save');
    try {
      await gradesApi.upsert(activity.id, row.student.id, { score: n, feedback: feedback.trim() || null, submissionId });
    } catch (err) {
      setError(err.message);
      setSaving(null);
      return;
    }
    toast.success(`Nota guardada: ${fullName(row.student)}`);
    // Primero se avanza/cierra y luego se refresca la lista: si el estudiante sale del
    // filtro actual ("Por calificar"), el modal no parpadea
    if (andNext) onNext();
    else onDone();
    invalidate();
  };

  const removeGrade = async () => {
    const ok = await confirm({ title: '¿Quitar la calificación?', description: 'La entrega volverá a quedar pendiente de calificar.', confirmText: 'Quitar nota', danger: true });
    if (!ok) return;
    setSaving('remove');
    try {
      await gradesApi.remove(activity.id, row.student.id);
      await invalidate();
      toast.success('Calificación eliminada');
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Avatar user={row.student} />
        <div>
          <p className="font-medium text-slate-900">{fullName(row.student)}</p>
          <p className="text-sm text-slate-500">{row.student.email}</p>
        </div>
      </div>

      {row.submissions.length > 1 && (
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Intentos">
          {row.submissions.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={s.id === submissionId}
              onClick={() => setSubmissionId(s.id)}
              className={`rounded-full px-3 py-1 text-sm font-medium ring-1 ${s.id === submissionId ? 'bg-indigo-600 text-white ring-indigo-600' : 'text-slate-600 ring-slate-300 hover:bg-slate-50'}`}
            >
              Intento {s.attempt}
            </button>
          ))}
        </div>
      )}

      {submissionId ? (
        <SubmissionDetail key={submissionId} submissionId={submissionId} />
      ) : (
        <Alert type="info">Este estudiante no ha hecho entregas. Puedes calificarle igualmente (p. ej. examen presencial).</Alert>
      )}

      <div className="space-y-4 border-t border-slate-100 pt-5">
        {error && <Alert type="error">{error}</Alert>}
        {row.grade?.isAutomatic && <Alert type="info">La nota actual se calculó automáticamente. Si la cambias, quedará como calificación manual.</Alert>}
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-40">
            <Input label={`Nota (máx. ${formatNumber(maxScore)})`} type="number" min="0" max={maxScore} step="any" value={score} onChange={(e) => setScore(e.target.value)} />
          </div>
          {autoScore !== undefined && String(autoScore) !== score && (
            <Button variant="ghost" size="sm" icon={Wand2} onClick={() => setScore(String(autoScore))}>
              Usar nota automática ({formatNumber(autoScore)})
            </Button>
          )}
        </div>
        <Textarea label="Comentarios para el estudiante (opcional)" rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        <div className="flex flex-wrap justify-between gap-2">
          <div>
            {row.grade && (
              <Button variant="ghost" className="text-red-600" loading={saving === 'remove'} onClick={removeGrade}>
                Quitar nota
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            {onNext && (
              <Button variant="secondary" loading={saving === 'next'} disabled={Boolean(saving)} onClick={() => save(true)}>
                Guardar y siguiente
              </Button>
            )}
            <Button loading={saving === 'save'} disabled={Boolean(saving)} onClick={() => save(false)}>
              Guardar nota
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Calificar a un estudiante. rows/index permiten pasar al siguiente de la lista.
 */
export default function GradeModal({ activity, rows, index, onIndexChange, onClose }) {
  const row = index !== null ? rows[index] : null;
  const hasNext = index !== null && index < rows.length - 1;
  return (
    <Modal open={Boolean(row)} onClose={onClose} size="lg" title="Calificar">
      {row && (
        <GradePanel
          key={row.student.id}
          activity={activity}
          row={row}
          onDone={onClose}
          onNext={hasNext ? () => onIndexChange(index + 1) : undefined}
        />
      )}
    </Modal>
  );
}
