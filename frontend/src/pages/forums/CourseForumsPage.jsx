import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Lock, LockOpen, MessagesSquare, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { forumsApi } from '../../api/forums';
import { forumKeys, useInvalidateForums } from '../../hooks/useForumQueries';
import useConfirm from '../../hooks/useConfirm';
import { timeAgo } from '../../lib/format';
import CourseAccessGate from '../../components/course/CourseAccessGate';
import CourseHeader from '../../components/course/CourseHeader';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input, { Textarea } from '../../components/ui/Input';
import Switch from '../../components/ui/Switch';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';

function ForumModal({ open, onClose, courseId, forum }) {
  const invalidate = useInvalidateForums();
  const [title, setTitle] = useState(forum?.title ?? '');
  const [description, setDescription] = useState(forum?.description ?? '');
  const [isLocked, setIsLocked] = useState(forum?.isLocked ?? false);
  const [error, setError] = useState('');
  const [titleError, setTitleError] = useState('');
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (title.trim().length < 3) return setTitleError('Mínimo 3 caracteres');
    setTitleError('');
    setSaving(true);
    try {
      const payload = { title: title.trim(), description: description.trim() || null, isLocked };
      if (forum) await forumsApi.update(forum.id, payload);
      else await forumsApi.create(courseId, payload);
      await invalidate();
      toast.success(forum ? 'Foro actualizado' : 'Foro creado');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={forum ? 'Editar foro' : 'Nuevo foro'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="forum-form" loading={saving}>
            {forum ? 'Guardar' : 'Crear foro'}
          </Button>
        </>
      }
    >
      <form id="forum-form" onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <Alert type="error">{error}</Alert>}
        <Input label="Título" value={title} error={titleError} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Dudas de la unidad 1" />
        <Textarea label="Descripción (opcional)" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        <Switch checked={isLocked} onChange={setIsLocked} label="Foro cerrado" description="Los estudiantes pueden leer, pero no abrir hilos ni responder." />
      </form>
    </Modal>
  );
}

function ForumsList({ course }) {
  const confirm = useConfirm();
  const invalidate = useInvalidateForums();
  const canManage = course.access.canManage;
  const [modal, setModal] = useState(null);

  const { data: forums, isPending, error, refetch } = useQuery({ queryKey: forumKeys.list(course.id), queryFn: () => forumsApi.list(course.id) });

  const run = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(err.message),
  });

  const toggleLock = (f) =>
    run.mutate(async () => {
      await forumsApi.update(f.id, { isLocked: !f.isLocked });
      toast.success(f.isLocked ? 'Foro reabierto' : 'Foro cerrado');
    });

  const remove = async (f) => {
    const ok = await confirm({
      title: `¿Eliminar el foro "${f.title}"?`,
      description: `Se borrarán sus ${f.threadsCount} hilo(s) y ${f.postsCount} respuesta(s). No se puede deshacer.`,
      confirmText: 'Eliminar foro',
      danger: true,
    });
    if (ok) run.mutate(async () => (await forumsApi.remove(f.id), toast.success('Foro eliminado')));
  };

  if (isPending) return <Spinner className="py-16" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex justify-end">
          <Button icon={Plus} onClick={() => setModal({})}>
            Nuevo foro
          </Button>
        </div>
      )}
      {forums.length === 0 ? (
        <Card>
          <EmptyState
            icon={MessagesSquare}
            title="Sin foros"
            description={canManage ? 'Crea un foro para que los estudiantes pregunten y debatan.' : 'El docente aún no ha creado foros.'}
          />
        </Card>
      ) : (
        <Card padded={false}>
          <ul className="divide-y divide-slate-100">
            {forums.map((f) => (
              <li key={f.id} className="flex items-center gap-4 px-5 py-4">
                <div className="rounded-lg bg-indigo-50 p-2.5">
                  <MessagesSquare className="size-5 text-indigo-600" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link to={`/forums/${f.id}`} className="font-medium text-slate-900 hover:text-indigo-700">
                      {f.title}
                    </Link>
                    {f.isLocked && <Badge color="amber">Cerrado</Badge>}
                  </div>
                  {f.description && <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{f.description}</p>}
                  <p className="mt-1 text-xs text-slate-500">
                    {f.threadsCount} hilo(s) · {f.postsCount} respuesta(s)
                    {f.lastActivityAt && ` · última actividad ${timeAgo(f.lastActivityAt)}`}
                  </p>
                </div>
                {canManage && (
                  <div className="flex shrink-0">
                    {[
                      [f.isLocked ? LockOpen : Lock, f.isLocked ? 'Reabrir foro' : 'Cerrar foro', () => toggleLock(f)],
                      [Pencil, 'Editar foro', () => setModal({ forum: f })],
                      [Trash2, 'Eliminar foro', () => remove(f)],
                    ].map(([Icon, label, onClick]) => (
                      <button
                        key={label}
                        type="button"
                        title={label}
                        onClick={onClick}
                        disabled={run.isPending}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-40"
                      >
                        <Icon className="size-4" />
                        <span className="sr-only">{label}</span>
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
      )}
      <ForumModal key={modal?.forum?.id ?? (modal ? 'new' : 'closed')} open={Boolean(modal)} onClose={() => setModal(null)} courseId={course.id} forum={modal?.forum} />
    </div>
  );
}

// /courses/:slug/forums
export default function CourseForumsPage() {
  const { slug } = useParams();
  return (
    <div className="mx-auto max-w-4xl">
      <CourseAccessGate idOrSlug={slug}>
        {(course) => (
          <>
            <CourseHeader course={course} />
            <ForumsList course={course} />
          </>
        )}
      </CourseAccessGate>
    </div>
  );
}
