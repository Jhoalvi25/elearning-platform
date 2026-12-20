import { useRef } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { BookOpen, ImageUp, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { categoriesApi, coursesApi } from '../../api/courses';
import { usersApi } from '../../api/users';
import useAuth from '../../hooks/useAuth';
import useForm from '../../hooks/useForm';
import useConfirm from '../../hooks/useConfirm';
import { useInvalidateCourse } from '../../hooks/useCourseQueries';
import { COURSE_STATUS, fullName } from '../../lib/format';
import Card from '../../components/ui/Card';
import Input, { Textarea } from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

const STATUS_OPTIONS = Object.entries(COURSE_STATUS).map(([value, { label }]) => ({ value, label }));
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

const toPayload = (v, isAdmin) => ({
  title: v.title.trim(),
  description: v.description.trim() || null,
  categoryId: v.categoryId ? Number(v.categoryId) : null,
  startDate: v.startDate || null,
  endDate: v.endDate || null,
  status: v.status,
  ...(isAdmin && v.teacherId && { teacherId: Number(v.teacherId) }),
});

const validate = (v, isAdmin) => {
  const errors = {};
  if (v.title.trim().length < 3) errors.title = 'El título debe tener al menos 3 caracteres';
  if (v.startDate && v.endDate && v.endDate < v.startDate) errors.endDate = 'Debe ser posterior a la fecha de inicio';
  if (isAdmin && !v.teacherId) errors.teacherId = 'Elige el docente del curso';
  return errors;
};

function ThumbnailCard({ course }) {
  const inputRef = useRef(null);
  const invalidate = useInvalidateCourse();
  const upload = useMutation({
    mutationFn: (file) => coursesApi.uploadThumbnail(course.id, file),
    onSuccess: async () => {
      await invalidate();
      toast.success('Portada actualizada');
    },
    onError: (err) => toast.error(err.message),
  });

  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return toast.error('Formato no permitido. Usa JPG, PNG, WEBP o GIF.');
    if (file.size > 2 * 1024 * 1024) return toast.error('La imagen no puede superar 2 MB');
    upload.mutate(file);
  };

  return (
    <Card title="Portada" description="Se muestra en el catálogo. Recomendado: 1280×720, máx. 2 MB.">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="aspect-video w-full overflow-hidden rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 sm:w-64">
          {course.thumbnailUrl ? (
            <img src={course.thumbnailUrl} alt="" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center">
              <BookOpen className="size-10 text-white/70" />
            </div>
          )}
        </div>
        <input ref={inputRef} type="file" accept={IMAGE_TYPES.join(',')} className="hidden" onChange={onFile} />
        <Button variant="secondary" icon={ImageUp} loading={upload.isPending} onClick={() => inputRef.current.click()}>
          {course.thumbnailUrl ? 'Cambiar portada' : 'Subir portada'}
        </Button>
      </div>
    </Card>
  );
}

function DangerZone({ course }) {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const invalidate = useInvalidateCourse();
  const remove = useMutation({
    mutationFn: () => coursesApi.remove(course.id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Curso eliminado');
      navigate('/my-courses');
    },
    onError: (err) => toast.error(err.message, { duration: 8000 }),
  });

  const onDelete = async () => {
    const ok = await confirm({
      title: `¿Eliminar "${course.title}"?`,
      description: 'Se borrarán sus unidades, clases, materiales, actividades y foros. Esta acción no se puede deshacer.',
      confirmText: 'Eliminar definitivamente',
      danger: true,
    });
    if (ok) remove.mutate();
  };

  return (
    <Card title="Zona de peligro">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-600">
          Si el curso tiene estudiantes, es mejor <strong>archivarlo</strong> (cambia el estado arriba) que eliminarlo.
        </p>
        <Button variant="danger" icon={Trash2} loading={remove.isPending} onClick={onDelete}>
          Eliminar curso
        </Button>
      </div>
    </Card>
  );
}

// Formulario de datos del curso. Sin "course" = creación.
export default function CourseInfoForm({ course }) {
  const { role } = useAuth();
  const isAdmin = role === 'admin';
  const navigate = useNavigate();
  const invalidate = useInvalidateCourse();

  const categories = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list, staleTime: 5 * 60_000 });
  const teachers = useQuery({
    queryKey: ['users', 'teachers'],
    queryFn: () => usersApi.list({ role: 'teacher', isActive: true, limit: 100 }).then((r) => r.data),
    enabled: isAdmin,
  });

  const { field, handleSubmit, formError, submitting } = useForm({
    title: course?.title ?? '',
    description: course?.description ?? '',
    categoryId: course?.categoryId ?? '',
    startDate: course?.startDate ?? '',
    endDate: course?.endDate ?? '',
    status: course?.status ?? 'draft',
    teacherId: course?.teacherId ?? '',
  });

  const onSubmit = handleSubmit(
    async (values) => {
      const payload = toPayload(values, isAdmin);
      if (course) {
        await coursesApi.update(course.id, payload);
        await invalidate();
        toast.success('Cambios guardados');
      } else {
        const created = await coursesApi.create(payload);
        await invalidate();
        toast.success('Curso creado. Ahora añade su contenido.');
        navigate(`/manage/courses/${created.id}?tab=content`, { replace: true });
      }
    },
    (v) => validate(v, isAdmin)
  );

  return (
    <div className="space-y-6">
      <Card title="Información del curso">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {formError && <Alert type="error">{formError}</Alert>}
          <Input label="Título" placeholder="Ej. Introducción a Python" {...field('title')} />
          <Textarea
            label="Descripción"
            rows={6}
            hint="Admite Markdown: **negrita**, listas con -, enlaces [texto](url)…"
            {...field('description')}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              label="Categoría"
              placeholder="Sin categoría"
              options={(categories.data ?? []).map((c) => ({ value: c.id, label: c.name }))}
              {...field('categoryId')}
            />
            <Select
              label="Estado"
              options={STATUS_OPTIONS}
              hint="Solo los cursos publicados aparecen en el catálogo."
              {...field('status')}
            />
            <Input label="Fecha de inicio" type="date" {...field('startDate')} />
            <Input label="Fecha de fin" type="date" {...field('endDate')} />
            {isAdmin && (
              <Select
                label="Docente"
                placeholder="Elige un docente…"
                options={(teachers.data ?? []).map((t) => ({ value: t.id, label: `${fullName(t)} (${t.email})` }))}
                {...field('teacherId')}
              />
            )}
          </div>
          <div className="flex justify-end">
            <Button type="submit" icon={Save} loading={submitting}>
              {course ? 'Guardar cambios' : 'Crear curso'}
            </Button>
          </div>
        </form>
      </Card>

      {course && <ThumbnailCard course={course} />}
      {course && <DangerZone course={course} />}
    </div>
  );
}
