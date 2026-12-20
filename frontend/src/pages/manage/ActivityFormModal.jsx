import { toast } from 'sonner';
import { activitiesApi } from '../../api/activities';
import { useCourseUnits } from '../../hooks/useCourseQueries';
import { useInvalidateActivities } from '../../hooks/useActivityQueries';
import useForm from '../../hooks/useForm';
import { ACTIVITY_TYPE_OPTIONS, formatNumber, fromLocalInput, hasQuestions, toLocalInput } from '../../lib/activities';
import Modal from '../../components/ui/Modal';
import Input, { Textarea } from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Switch from '../../components/ui/Switch';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

const initialValues = (a) => ({
  title: a?.title ?? '',
  type: a?.type ?? 'assignment',
  unitId: a?.unitId ?? '',
  description: a?.description ?? '',
  maxScore: a ? String(Number(a.maxScore)) : '100',
  weight: a ? String(Number(a.weight)) : '0',
  availableFrom: toLocalInput(a?.availableFrom),
  dueDate: toLocalInput(a?.dueDate),
  allowLate: a?.allowLate ?? false,
  maxAttempts: a ? String(a.maxAttempts) : '1',
  isPublished: a?.isPublished ?? false,
});

function validate(v, weightAvailable) {
  const errors = {};
  const num = (x) => (x === '' ? NaN : Number(x));
  if (v.title.trim().length < 3) errors.title = 'Mínimo 3 caracteres';
  if (!(num(v.maxScore) > 0 && num(v.maxScore) <= 1000)) errors.maxScore = 'Entre 0 y 1000';
  const w = num(v.weight);
  if (!(w >= 0 && w <= 100)) errors.weight = 'Entre 0 y 100';
  else if (w > weightAvailable) errors.weight = `Solo queda ${formatNumber(weightAvailable)}% disponible`;
  const att = num(v.maxAttempts);
  if (!(Number.isInteger(att) && att >= 1 && att <= 20)) errors.maxAttempts = 'Entre 1 y 20';
  if (v.availableFrom && v.dueDate && v.dueDate <= v.availableFrom) errors.dueDate = 'Debe ser posterior a la apertura';
  return errors;
}

/**
 * Crear/editar una actividad.
 * usedWeight: peso ya asignado en el curso por OTRAS actividades (para avisar antes de enviar).
 */
export default function ActivityFormModal({ open, onClose, courseId, activity, usedWeight = 0, onSaved }) {
  const invalidate = useInvalidateActivities();
  const units = useCourseUnits(courseId, open);
  const { values, setValues, field, handleSubmit, formError, submitting } = useForm(initialValues(activity));
  const weightAvailable = Math.max(0, Math.round((100 - usedWeight) * 100) / 100);
  const isNewQuiz = !activity && values.type === 'quiz';

  const onSubmit = handleSubmit(
    async (v) => {
      const payload = {
        title: v.title.trim(),
        type: v.type,
        unitId: v.unitId ? Number(v.unitId) : null,
        description: v.description.trim() || null,
        maxScore: Number(v.maxScore),
        weight: Number(v.weight),
        availableFrom: fromLocalInput(v.availableFrom),
        dueDate: fromLocalInput(v.dueDate),
        allowLate: v.allowLate,
        maxAttempts: Number(v.maxAttempts),
        isPublished: isNewQuiz ? false : v.isPublished,
      };
      const saved = activity ? await activitiesApi.update(activity.id, payload) : await activitiesApi.create(courseId, payload);
      await invalidate();
      toast.success(activity ? 'Actividad guardada' : 'Actividad creada');
      onSaved?.(saved, { created: !activity });
      onClose();
    },
    (v) => validate(v, weightAvailable)
  );

  const set = (name) => (value) => setValues((v) => ({ ...v, [name]: value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={activity ? 'Editar actividad' : 'Nueva actividad'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="activity-form" loading={submitting}>
            {activity ? 'Guardar' : 'Crear actividad'}
          </Button>
        </>
      }
    >
      <form id="activity-form" onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <Input label="Título" placeholder="Ej. Tarea 1: Variables" {...field('title')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label="Tipo" options={ACTIVITY_TYPE_OPTIONS} {...field('type')} />
          <Select
            label="Unidad (opcional)"
            placeholder="Todo el curso"
            options={(units.data ?? []).map((u) => ({ value: u.id, label: u.title }))}
            {...field('unitId')}
          />
        </div>
        <Textarea label="Instrucciones" rows={5} hint="Admite Markdown." {...field('description')} />
        <div className="grid gap-5 sm:grid-cols-3">
          <Input label="Puntuación máxima" type="number" min="1" step="any" {...field('maxScore')} />
          <Input label="Peso en la nota (%)" type="number" min="0" max="100" step="any" hint={`Disponible: ${formatNumber(weightAvailable)}%`} {...field('weight')} />
          <Input label="Intentos permitidos" type="number" min="1" max="20" {...field('maxAttempts')} />
          <Input label="Disponible desde" type="datetime-local" hint="Vacío: desde ya" {...field('availableFrom')} />
          <Input label="Fecha límite" type="datetime-local" hint="Vacío: sin límite" {...field('dueDate')} />
        </div>
        <div className="space-y-4">
          <Switch checked={values.allowLate} onChange={set('allowLate')} label="Admitir entregas tardías" description="Después de la fecha límite se aceptan, marcadas como «con retraso»." />
          <Switch
            checked={isNewQuiz ? false : values.isPublished}
            onChange={set('isPublished')}
            disabled={isNewQuiz}
            label="Publicada"
            description={
              isNewQuiz
                ? 'Primero crea el cuestionario y añade sus preguntas; después podrás publicarlo.'
                : 'Los estudiantes solo ven las actividades publicadas.'
            }
          />
        </div>
        {hasQuestions(values.type) && !activity && (
          <Alert type="info">Tras crearla podrás añadir las preguntas, que se corrigen automáticamente (salvo las de desarrollo).</Alert>
        )}
      </form>
    </Modal>
  );
}
