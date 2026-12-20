import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, ExternalLink, Eye, EyeOff, Layers, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { lessonsApi, unitsApi } from '../../api/content';
import { useCourseUnits, useInvalidateCourse } from '../../hooks/useCourseQueries';
import useConfirm from '../../hooks/useConfirm';
import useForm from '../../hooks/useForm';
import { formatDuration } from '../../lib/format';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input, { Textarea } from '../../components/ui/Input';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';
import LessonEditorModal from './LessonEditorModal';

/**
 * Mueve el elemento "index" una posición (dir = -1 | 1) y devuelve solo los
 * cambios de posición necesarios ({ id, position }) para persistir el nuevo orden.
 */
function reorder(items, index, dir) {
  const next = [...items];
  [next[index], next[index + dir]] = [next[index + dir], next[index]];
  return next.map((item, i) => ({ id: item.id, position: i + 1, changed: item.position !== i + 1 })).filter((x) => x.changed);
}

function IconButton({ icon: Icon, label, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-1.5 text-slate-400 transition disabled:cursor-not-allowed disabled:opacity-30 ${
        danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-slate-100 hover:text-slate-700'
      }`}
    >
      <Icon className="size-4" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

function UnitFormModal({ courseId, unit, open, onClose }) {
  const invalidate = useInvalidateCourse();
  const { field, handleSubmit, formError, submitting } = useForm({ title: unit?.title ?? '', description: unit?.description ?? '' });

  const onSubmit = handleSubmit(
    async (v) => {
      const payload = { title: v.title.trim(), description: v.description.trim() || null };
      if (unit) await unitsApi.update(unit.id, payload);
      else await unitsApi.create(courseId, payload);
      await invalidate();
      toast.success(unit ? 'Unidad actualizada' : 'Unidad creada');
      onClose();
    },
    (v) => (v.title.trim() ? {} : { title: 'El título es obligatorio' })
  );

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={unit ? 'Editar unidad' : 'Nueva unidad'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="unit-form" loading={submitting}>
            {unit ? 'Guardar' : 'Crear unidad'}
          </Button>
        </>
      }
    >
      <form id="unit-form" onSubmit={onSubmit} className="space-y-4" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <Input label="Título" placeholder="Ej. Unidad 1: Fundamentos" autoFocus {...field('title')} />
        <Textarea label="Descripción (opcional)" rows={3} {...field('description')} />
      </form>
    </Modal>
  );
}

function LessonRow({ lesson, index, total, busy, onMove, onEdit, onTogglePublish, onDelete }) {
  return (
    <li className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
      <span className="w-6 text-center text-xs font-medium text-slate-400">{index + 1}</span>
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <p className="truncate text-sm font-medium text-slate-800 hover:text-indigo-700">{lesson.title}</p>
        <p className="flex items-center gap-3 text-xs text-slate-500">
          {lesson.isPublished ? (
            <span className="text-green-600">Publicada</span>
          ) : (
            <span className="text-amber-600">Borrador</span>
          )}
          {lesson.durationMinutes > 0 && <span>{formatDuration(lesson.durationMinutes)}</span>}
          {lesson.materialsCount > 0 && (
            <span className="flex items-center gap-1">
              <Paperclip className="size-3" /> {lesson.materialsCount}
            </span>
          )}
        </p>
      </button>
      <div className="flex shrink-0 items-center">
        <IconButton icon={ArrowUp} label="Subir" disabled={busy || index === 0} onClick={() => onMove(-1)} />
        <IconButton icon={ArrowDown} label="Bajar" disabled={busy || index === total - 1} onClick={() => onMove(1)} />
        <IconButton
          icon={lesson.isPublished ? EyeOff : Eye}
          label={lesson.isPublished ? 'Pasar a borrador' : 'Publicar'}
          disabled={busy}
          onClick={onTogglePublish}
        />
        <IconButton icon={Pencil} label="Editar clase" onClick={onEdit} />
        <IconButton icon={Trash2} label="Eliminar clase" danger disabled={busy} onClick={onDelete} />
      </div>
    </li>
  );
}

export default function CourseContentManager({ course }) {
  const confirm = useConfirm();
  const invalidate = useInvalidateCourse();
  const units = useCourseUnits(course.id);
  const [unitModal, setUnitModal] = useState(null); // { unit? }
  const [lessonTarget, setLessonTarget] = useState(null); // { unitId } | { lessonId }

  const run = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: () => invalidate(),
    onError: (err) => {
      toast.error(err.message);
      invalidate();
    },
  });
  const busy = run.isPending;

  const moveUnit = (index, dir) =>
    run.mutate(() => Promise.all(reorder(units.data, index, dir).map(({ id, position }) => unitsApi.update(id, { position }))));
  const moveLesson = (lessons, index, dir) =>
    run.mutate(() => Promise.all(reorder(lessons, index, dir).map(({ id, position }) => lessonsApi.update(id, { position }))));
  const togglePublish = (lesson) =>
    run.mutate(async () => {
      await lessonsApi.update(lesson.id, { isPublished: !lesson.isPublished });
      toast.success(lesson.isPublished ? 'Clase pasada a borrador' : 'Clase publicada');
    });

  const deleteUnit = async (unit) => {
    const ok = await confirm({
      title: `¿Eliminar la unidad "${unit.title}"?`,
      description: `Se eliminarán también sus ${unit.lessons.length} clase(s), con sus materiales y el progreso de los estudiantes.`,
      confirmText: 'Eliminar unidad',
      danger: true,
    });
    if (ok) run.mutate(async () => (await unitsApi.remove(unit.id), toast.success('Unidad eliminada')));
  };
  const deleteLesson = async (lesson) => {
    const ok = await confirm({
      title: `¿Eliminar la clase "${lesson.title}"?`,
      description: 'Se eliminarán sus materiales y el progreso de los estudiantes en ella.',
      confirmText: 'Eliminar clase',
      danger: true,
    });
    if (ok) run.mutate(async () => (await lessonsApi.remove(lesson.id), toast.success('Clase eliminada')));
  };

  if (units.isPending) return <Spinner className="py-16" />;
  if (units.isError) return <QueryError error={units.error} onRetry={units.refetch} />;

  const firstLesson = units.data.flatMap((u) => u.lessons)[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-600">
          Organiza el curso en unidades y clases. Los estudiantes solo ven las clases <strong>publicadas</strong>.
        </p>
        <div className="flex gap-2">
          {firstLesson && (
            <Link
              to={`/learn/${course.id}/${firstLesson.id}`}
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              <ExternalLink className="size-4" /> Vista del estudiante
            </Link>
          )}
          <Button icon={Plus} onClick={() => setUnitModal({})}>
            Nueva unidad
          </Button>
        </div>
      </div>

      {units.data.length === 0 ? (
        <Card>
          <EmptyState
            icon={Layers}
            title="Este curso aún no tiene contenido"
            description="Empieza creando la primera unidad; después añade sus clases."
            action={
              <Button icon={Plus} onClick={() => setUnitModal({})}>
                Crear primera unidad
              </Button>
            }
          />
        </Card>
      ) : (
        units.data.map((unit, ui) => (
          <Card
            key={unit.id}
            padded={false}
            title={`Unidad ${ui + 1}: ${unit.title}`}
            description={unit.description}
            action={
              <div className="flex shrink-0 items-center">
                <IconButton icon={ArrowUp} label="Subir unidad" disabled={busy || ui === 0} onClick={() => moveUnit(ui, -1)} />
                <IconButton icon={ArrowDown} label="Bajar unidad" disabled={busy || ui === units.data.length - 1} onClick={() => moveUnit(ui, 1)} />
                <IconButton icon={Pencil} label="Editar unidad" onClick={() => setUnitModal({ unit })} />
                <IconButton icon={Trash2} label="Eliminar unidad" danger disabled={busy} onClick={() => deleteUnit(unit)} />
              </div>
            }
          >
            {unit.lessons.length > 0 && (
              <ul className="divide-y divide-slate-100">
                {unit.lessons.map((lesson, li) => (
                  <LessonRow
                    key={lesson.id}
                    lesson={lesson}
                    index={li}
                    total={unit.lessons.length}
                    busy={busy}
                    onMove={(dir) => moveLesson(unit.lessons, li, dir)}
                    onEdit={() => setLessonTarget({ lessonId: lesson.id })}
                    onTogglePublish={() => togglePublish(lesson)}
                    onDelete={() => deleteLesson(lesson)}
                  />
                ))}
              </ul>
            )}
            <div className="border-t border-slate-100 px-4 py-2">
              <Button variant="ghost" size="sm" icon={Plus} onClick={() => setLessonTarget({ unitId: unit.id })}>
                Añadir clase
              </Button>
            </div>
          </Card>
        ))
      )}

      {/* key: el formulario se reinicia para cada unidad */}
      <UnitFormModal
        key={unitModal?.unit?.id ?? (unitModal ? 'new' : 'closed')}
        courseId={course.id}
        unit={unitModal?.unit}
        open={Boolean(unitModal)}
        onClose={() => setUnitModal(null)}
      />
      <LessonEditorModal target={lessonTarget} onClose={() => setLessonTarget(null)} />
    </div>
  );
}
