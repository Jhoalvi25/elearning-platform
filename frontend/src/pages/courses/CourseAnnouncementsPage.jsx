import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Megaphone, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { announcementsApi } from '../../api/announcements';
import { announcementKeys, useInvalidateAnnouncements } from '../../hooks/useForumQueries';
import useConfirm from '../../hooks/useConfirm';
import CourseAccessGate from '../../components/course/CourseAccessGate';
import CourseHeader from '../../components/course/CourseHeader';
import AuthorLine from '../../components/forum/AuthorLine';
import MarkdownEditor from '../../components/forum/MarkdownEditor';
import Markdown from '../../components/Markdown';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';

function AnnouncementModal({ open, onClose, courseId, announcement }) {
  const invalidate = useInvalidateAnnouncements();
  const [title, setTitle] = useState(announcement?.title ?? '');
  const [content, setContent] = useState(announcement?.content ?? '');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (title.trim().length < 3) errs.title = 'Mínimo 3 caracteres';
    if (!content.trim()) errs.content = 'Escribe el contenido del anuncio';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    setFormError('');
    try {
      const payload = { title: title.trim(), content: content.trim() };
      if (announcement) await announcementsApi.update(announcement.id, payload);
      else await announcementsApi.create(courseId, payload);
      await invalidate();
      toast.success(announcement ? 'Anuncio actualizado' : 'Anuncio publicado');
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
      title={announcement ? 'Editar anuncio' : 'Nuevo anuncio'}
      description={announcement ? undefined : 'Lo verán todos los estudiantes del curso en su panel de inicio.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="announcement-form" loading={saving}>
            {announcement ? 'Guardar' : 'Publicar anuncio'}
          </Button>
        </>
      }
    >
      <form id="announcement-form" onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <Input label="Título" value={title} error={errors.title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Cambio de fecha del examen" />
        <MarkdownEditor label="Contenido" rows={7} value={content} error={errors.content} onChange={setContent} />
      </form>
    </Modal>
  );
}

function AnnouncementsList({ course }) {
  const confirm = useConfirm();
  const invalidate = useInvalidateAnnouncements();
  const canManage = course.access.canManage;
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // { announcement? }
  const params = { page, limit: 10 };

  const { data, isPending, error, refetch, isPlaceholderData } = useQuery({
    queryKey: announcementKeys.list(course.id, params),
    queryFn: () => announcementsApi.list(course.id, params),
    placeholderData: keepPreviousData,
  });

  // Enlace desde el panel (#announcement-ID): desplaza hasta el anuncio cuando ya está pintado
  const { hash } = useLocation();
  useEffect(() => {
    if (hash.startsWith('#announcement-') && data) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
  }, [hash, data]);

  const remove = useMutation({
    mutationFn: (id) => announcementsApi.remove(id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Anuncio eliminado');
    },
    onError: (err) => toast.error(err.message),
  });

  const onDelete = async (a) => {
    const ok = await confirm({ title: `¿Eliminar "${a.title}"?`, description: 'Desaparecerá para todos los estudiantes.', confirmText: 'Eliminar', danger: true });
    if (ok) remove.mutate(a.id);
  };

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex justify-end">
          <Button icon={Plus} onClick={() => setModal({})}>
            Nuevo anuncio
          </Button>
        </div>
      )}
      {isPending && <Spinner className="py-16" />}
      {error && <QueryError error={error} onRetry={refetch} />}
      {data?.data.length === 0 && (
        <Card>
          <EmptyState icon={Megaphone} title="Sin anuncios" description={canManage ? 'Publica avisos importantes para tus estudiantes.' : 'El docente aún no ha publicado anuncios.'} />
        </Card>
      )}
      <div className={`space-y-4 ${isPlaceholderData ? 'opacity-60' : ''}`}>
        {data?.data.map((a) => (
          <article key={a.id} id={`announcement-${a.id}`} className={`scroll-mt-6 rounded-xl bg-white p-5 shadow-sm ${hash === `#announcement-${a.id}` ? 'ring-2 ring-indigo-400' : 'ring-1 ring-slate-200'}`}>
            <div className="mb-3 flex items-start justify-between gap-4">
              <AuthorLine author={a.author} date={a.createdAt} editedAt={a.updatedAt !== a.createdAt ? a.updatedAt : null} />
              {canManage && (
                <div className="flex shrink-0">
                  <button type="button" title="Editar anuncio" onClick={() => setModal({ announcement: a })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                    <Pencil className="size-4" />
                    <span className="sr-only">Editar anuncio</span>
                  </button>
                  <button type="button" title="Eliminar anuncio" onClick={() => onDelete(a)} className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="size-4" />
                    <span className="sr-only">Eliminar anuncio</span>
                  </button>
                </div>
              )}
            </div>
            <h2 className="mb-2 text-lg font-semibold text-slate-900">{a.title}</h2>
            <Markdown>{a.content}</Markdown>
          </article>
        ))}
      </div>
      <Pagination meta={data?.meta} onPageChange={setPage} />

      <AnnouncementModal
        key={modal?.announcement?.id ?? (modal ? 'new' : 'closed')}
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        courseId={course.id}
        announcement={modal?.announcement}
      />
    </div>
  );
}

// /courses/:slug/announcements
export default function CourseAnnouncementsPage() {
  const { slug } = useParams();
  return (
    <div className="mx-auto max-w-4xl">
      <CourseAccessGate idOrSlug={slug}>
        {(course) => (
          <>
            <CourseHeader course={course} />
            <AnnouncementsList course={course} />
          </>
        )}
      </CourseAccessGate>
    </div>
  );
}
