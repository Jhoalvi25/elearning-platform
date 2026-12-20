import { useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Eye, Link2, Pencil, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { lessonsApi, materialsApi } from '../../api/content';
import { courseKeys, useInvalidateCourse } from '../../hooks/useCourseQueries';
import useForm from '../../hooks/useForm';
import useConfirm from '../../hooks/useConfirm';
import Modal from '../../components/ui/Modal';
import Input, { Textarea } from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Switch from '../../components/ui/Switch';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import Markdown from '../../components/Markdown';
import MaterialsList from '../../components/MaterialsList';

const MAX_FILE_MB = 20;
const isUrl = (s) => {
  try {
    return ['http:', 'https:'].includes(new URL(s).protocol);
  } catch {
    return false;
  }
};

function validateLesson(v) {
  const errors = {};
  if (!v.title.trim()) errors.title = 'El título es obligatorio';
  if (v.videoUrl.trim() && !isUrl(v.videoUrl.trim())) errors.videoUrl = 'Introduce una URL válida (https://…)';
  if (v.durationMinutes !== '' && !(Number.isInteger(Number(v.durationMinutes)) && Number(v.durationMinutes) >= 0)) {
    errors.durationMinutes = 'Debe ser un número entero de minutos';
  }
  return errors;
}

function MaterialsSection({ lesson }) {
  const confirm = useConfirm();
  const invalidate = useInvalidateCourse();
  const fileRef = useRef(null);
  const [link, setLink] = useState({ title: '', url: '' });
  const [linkError, setLinkError] = useState('');

  const onError = (err) => toast.error(err.message);
  const addLink = useMutation({
    mutationFn: () => materialsApi.createLink(lesson.id, { title: link.title.trim(), url: link.url.trim(), type: 'link' }),
    onSuccess: async () => {
      setLink({ title: '', url: '' });
      await invalidate();
      toast.success('Enlace añadido');
    },
    onError,
  });
  const upload = useMutation({
    mutationFn: (file) => materialsApi.upload(lesson.id, file),
    onSuccess: async () => {
      await invalidate();
      toast.success('Archivo subido');
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: (id) => materialsApi.remove(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Material eliminado');
    },
    onError,
  });

  const onAddLink = (e) => {
    e.preventDefault();
    if (!link.title.trim()) return setLinkError('Pon un título al enlace');
    if (!isUrl(link.url.trim())) return setLinkError('Introduce una URL válida (https://…)');
    setLinkError('');
    addLink.mutate();
  };

  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_FILE_MB * 1024 * 1024) return toast.error(`El archivo no puede superar ${MAX_FILE_MB} MB`);
    upload.mutate(file);
  };

  const onDelete = async (material) => {
    const ok = await confirm({ title: `¿Eliminar "${material.title}"?`, description: 'Los estudiantes dejarán de verlo.', confirmText: 'Eliminar', danger: true });
    if (ok) remove.mutate(material.id);
  };

  return (
    <section className="space-y-4 border-t border-slate-100 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold text-slate-900">Materiales</h3>
        <input ref={fileRef} type="file" className="hidden" onChange={onFile} data-testid="material-file" />
        <Button size="sm" variant="secondary" icon={Upload} loading={upload.isPending} onClick={() => fileRef.current.click()}>
          Subir archivo
        </Button>
      </div>
      {lesson.materials?.length ? (
        <MaterialsList materials={lesson.materials} onDelete={onDelete} deletingId={remove.isPending ? remove.variables : null} />
      ) : (
        <p className="text-sm text-slate-500">Aún no hay materiales. Sube PDFs, presentaciones o añade enlaces (máx. {MAX_FILE_MB} MB por archivo).</p>
      )}
      <form onSubmit={onAddLink} className="grid gap-3 rounded-lg bg-slate-50 p-3 sm:grid-cols-[1fr_1.5fr_auto] sm:items-start">
        <Input placeholder="Título del enlace" value={link.title} onChange={(e) => setLink((l) => ({ ...l, title: e.target.value }))} />
        <Input placeholder="https://…" value={link.url} error={linkError || undefined} onChange={(e) => setLink((l) => ({ ...l, url: e.target.value }))} />
        <Button type="submit" variant="secondary" icon={Link2} loading={addLink.isPending}>
          Añadir
        </Button>
      </form>
    </section>
  );
}

function LessonForm({ lesson, unitId, onSaved, onClose }) {
  const invalidate = useInvalidateCourse();
  const [preview, setPreview] = useState(false);
  const { values, setValues, field, handleSubmit, formError, submitting } = useForm({
    title: lesson?.title ?? '',
    videoUrl: lesson?.videoUrl ?? '',
    durationMinutes: lesson?.durationMinutes ?? '',
    content: lesson?.content ?? '',
    isPublished: lesson?.isPublished ?? false,
  });

  const onSubmit = handleSubmit(async (v) => {
    const payload = {
      title: v.title.trim(),
      videoUrl: v.videoUrl.trim() || null,
      durationMinutes: v.durationMinutes === '' ? null : Number(v.durationMinutes),
      content: v.content || null,
      isPublished: v.isPublished,
    };
    const saved = lesson ? await lessonsApi.update(lesson.id, payload) : await lessonsApi.create(unitId, payload);
    await invalidate();
    toast.success(lesson ? 'Clase guardada' : 'Clase creada. Ya puedes añadirle materiales.');
    onSaved(saved);
  }, validateLesson);

  return (
    <form id="lesson-form" onSubmit={onSubmit} className="space-y-5" noValidate>
      {formError && <Alert type="error">{formError}</Alert>}
      <Input label="Título" placeholder="Ej. Variables y tipos de datos" {...field('title')} />
      <div className="grid gap-5 sm:grid-cols-[1fr_10rem]">
        <Input label="Video (opcional)" placeholder="https://www.youtube.com/watch?v=…" hint="YouTube, Vimeo o un archivo .mp4" {...field('videoUrl')} />
        <Input label="Duración (min)" type="number" min="0" {...field('durationMinutes')} />
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-sm font-medium text-slate-700">Contenido</span>
          <button type="button" onClick={() => setPreview((p) => !p)} className="flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700">
            {preview ? <Pencil className="size-4" /> : <Eye className="size-4" />}
            {preview ? 'Editar' : 'Vista previa'}
          </button>
        </div>
        {preview ? (
          <div className="min-h-48 rounded-lg border border-slate-200 p-4">
            {values.content.trim() ? <Markdown>{values.content}</Markdown> : <p className="text-sm text-slate-400">Nada que mostrar todavía.</p>}
          </div>
        ) : (
          <Textarea rows={10} className="font-mono text-sm" placeholder={'## Objetivos\n\n- …'} hint="Admite Markdown: títulos (##), listas, **negrita**, `código`, tablas y enlaces." {...field('content')} />
        )}
      </div>
      <Switch
        checked={values.isPublished}
        onChange={(isPublished) => setValues((v) => ({ ...v, isPublished }))}
        label="Publicada"
        description="Las clases en borrador solo las ven docentes y administradores."
      />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cerrar
        </Button>
        <Button type="submit" loading={submitting}>
          {lesson ? 'Guardar clase' : 'Crear clase'}
        </Button>
      </div>
    </form>
  );
}

/**
 * Crear/editar una clase. Al crearla, el modal pasa a modo edición para poder
 * añadir materiales (necesitan que la clase exista).
 * target: { unitId } para crear, { lessonId } para editar.
 */
export default function LessonEditorModal({ target, onClose }) {
  const [createdId, setCreatedId] = useState(null);
  const lessonId = target?.lessonId ?? createdId;

  const lesson = useQuery({
    queryKey: courseKeys.lesson(lessonId),
    queryFn: () => lessonsApi.get(lessonId),
    enabled: Boolean(lessonId),
  });

  const close = () => {
    setCreatedId(null);
    onClose();
  };

  return (
    <Modal open={Boolean(target)} onClose={close} size="xl" title={lessonId ? 'Editar clase' : 'Nueva clase'}>
      {lessonId && lesson.isPending ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : lessonId && lesson.isError ? (
        <Alert type="error">{lesson.error.message}</Alert>
      ) : (
        <div className="space-y-6">
          {/* key: reinicia el formulario al cambiar de clase */}
          <LessonForm
            key={lessonId ?? 'new'}
            lesson={lessonId ? lesson.data : null}
            unitId={target?.unitId}
            onSaved={(saved) => !lessonId && setCreatedId(saved.id)}
            onClose={close}
          />
          {lessonId && <MaterialsSection lesson={lesson.data} />}
        </div>
      )}
    </Modal>
  );
}
