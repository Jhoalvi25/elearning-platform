import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { questionsApi } from '../../api/activities';
import { useInvalidateActivities } from '../../hooks/useActivityQueries';
import { QUESTION_TYPE_OPTIONS } from '../../lib/activities';
import Modal from '../../components/ui/Modal';
import Input, { Textarea } from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

const MAX_OPTIONS = 20;

const initialState = (q) => ({
  type: q?.type ?? 'multiple_choice',
  statement: q?.statement ?? '',
  points: q ? String(Number(q.points)) : '1',
  options: q?.type === 'multiple_choice' ? q.options : ['', ''],
  correctIndex: q?.type === 'multiple_choice' ? q.correctAnswer : 0,
  correctBool: q?.type === 'true_false' ? q.correctAnswer : true,
  accepted: q?.type === 'short_answer' ? [q.correctAnswer].flat().join('\n') : '',
});

function validate(s) {
  const errors = {};
  if (!s.statement.trim()) errors.statement = 'Escribe el enunciado';
  if (!(Number(s.points) > 0)) errors.points = 'Debe ser mayor que 0';
  if (s.type === 'multiple_choice') {
    const filled = s.options.map((o) => o.trim());
    if (filled.length < 2 || filled.some((o) => !o)) errors.options = 'Completa todas las opciones (mínimo 2)';
    else if (new Set(filled.map((o) => o.toLowerCase())).size !== filled.length) errors.options = 'Hay opciones repetidas';
  }
  if (s.type === 'short_answer' && !s.accepted.split('\n').some((x) => x.trim())) errors.accepted = 'Indica al menos una respuesta aceptada';
  return errors;
}

const toPayload = (s) => ({
  type: s.type,
  statement: s.statement.trim(),
  points: Number(s.points),
  options: s.type === 'multiple_choice' ? s.options.map((o) => o.trim()) : null,
  correctAnswer:
    s.type === 'multiple_choice'
      ? s.correctIndex
      : s.type === 'true_false'
        ? s.correctBool
        : s.type === 'short_answer'
          ? s.accepted.split('\n').map((x) => x.trim()).filter(Boolean)
          : null,
});

export default function QuestionFormModal({ open, onClose, activityId, question }) {
  const invalidate = useInvalidateActivities();
  const [s, setS] = useState(() => initialState(question));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const set = (patch) => setS((prev) => ({ ...prev, ...patch }));

  const setOption = (i, value) => set({ options: s.options.map((o, j) => (j === i ? value : o)) });
  const removeOption = (i) =>
    set({
      options: s.options.filter((_, j) => j !== i),
      correctIndex: s.correctIndex === i ? 0 : s.correctIndex > i ? s.correctIndex - 1 : s.correctIndex,
    });

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = validate(s);
    setErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      if (question) await questionsApi.update(question.id, toPayload(s));
      else await questionsApi.create(activityId, toPayload(s));
      await invalidate();
      toast.success(question ? 'Pregunta guardada' : 'Pregunta añadida');
      onClose();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={question ? 'Editar pregunta' : 'Nueva pregunta'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="question-form" loading={saving}>
            {question ? 'Guardar' : 'Añadir pregunta'}
          </Button>
        </>
      }
    >
      <form id="question-form" onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
          <Select label="Tipo de pregunta" options={QUESTION_TYPE_OPTIONS} value={s.type} onChange={(e) => set({ type: e.target.value })} />
          <Input label="Puntos" type="number" min="0.5" step="any" value={s.points} error={errors.points} onChange={(e) => set({ points: e.target.value })} />
        </div>
        <Textarea label="Enunciado" rows={3} value={s.statement} error={errors.statement} onChange={(e) => set({ statement: e.target.value })} />

        {s.type === 'multiple_choice' && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Opciones · marca la correcta</legend>
            <div className="space-y-2">
              {s.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="correct-option"
                    aria-label={`Opción ${i + 1} es la correcta`}
                    checked={s.correctIndex === i}
                    onChange={() => set({ correctIndex: i })}
                    className="size-4 accent-green-600"
                  />
                  <input
                    value={opt}
                    onChange={(e) => setOption(i, e.target.value)}
                    placeholder={`Opción ${i + 1}`}
                    aria-label={`Texto de la opción ${i + 1}`}
                    className={`block w-full rounded-lg border-0 px-3 py-2 text-sm text-slate-900 ring-1 ring-inset focus:ring-2 focus:ring-inset focus:ring-indigo-500 ${
                      s.correctIndex === i ? 'bg-green-50 ring-green-300' : 'bg-surface ring-slate-200'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => removeOption(i)}
                    disabled={s.options.length <= 2}
                    title="Quitar opción"
                    className="rounded p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-30"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ))}
            </div>
            {errors.options && <p className="mt-1.5 text-sm text-red-600">{errors.options}</p>}
            {s.options.length < MAX_OPTIONS && (
              <Button variant="ghost" size="sm" icon={Plus} className="mt-2" onClick={() => set({ options: [...s.options, ''] })}>
                Añadir opción
              </Button>
            )}
          </fieldset>
        )}

        {s.type === 'true_false' && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Respuesta correcta</legend>
            <div className="flex gap-2">
              {[
                [true, 'Verdadero'],
                [false, 'Falso'],
              ].map(([v, label]) => (
                <label
                  key={label}
                  className={`flex flex-1 cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1 ${s.correctBool === v ? 'bg-green-50 ring-green-300' : 'ring-slate-200'}`}
                >
                  <input type="radio" name="correct-bool" checked={s.correctBool === v} onChange={() => set({ correctBool: v })} className="accent-green-600" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {s.type === 'short_answer' && (
          <Textarea
            label="Respuestas aceptadas"
            rows={3}
            hint="Una por línea. No distingue mayúsculas ni espacios extra."
            value={s.accepted}
            error={errors.accepted}
            onChange={(e) => set({ accepted: e.target.value })}
          />
        )}

        {s.type === 'essay' && (
          <Alert type="info">Las preguntas de desarrollo no se corrigen solas: la nota quedará pendiente hasta que la revises en «Entregas».</Alert>
        )}
      </form>
    </Modal>
  );
}
