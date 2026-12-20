import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Eye, Lock, MessageCircle, MessagesSquare, Pin, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { forumsApi } from '../../api/forums';
import { forumKeys, useInvalidateForums } from '../../hooks/useForumQueries';
import useDebounce from '../../hooks/useDebounce';
import { fullName, timeAgo } from '../../lib/format';
import CourseAccessGate from '../../components/course/CourseAccessGate';
import CourseHeader from '../../components/course/CourseHeader';
import MarkdownEditor from '../../components/forum/MarkdownEditor';
import Avatar from '../../components/ui/Avatar';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Alert from '../../components/ui/Alert';
import Modal from '../../components/ui/Modal';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';

function NewThreadModal({ open, onClose, forumId }) {
  const navigate = useNavigate();
  const invalidate = useInvalidateForums();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (title.trim().length < 3) errs.title = 'Mínimo 3 caracteres';
    if (!content.trim()) errs.content = 'Explica tu pregunta o tema';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const thread = await forumsApi.createThread(forumId, { title: title.trim(), content: content.trim() });
      await invalidate();
      toast.success('Hilo publicado');
      navigate(`/threads/${thread.id}`);
    } catch (err) {
      setFormError(err.message);
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Nuevo hilo"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="thread-form" loading={saving}>
            Publicar
          </Button>
        </>
      }
    >
      <form id="thread-form" onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <Input label="Título" value={title} error={errors.title} onChange={(e) => setTitle(e.target.value)} placeholder="Resume tu pregunta en una frase" />
        <MarkdownEditor label="Mensaje" rows={7} value={content} error={errors.content} onChange={setContent} />
      </form>
    </Modal>
  );
}

function ThreadRow({ t }) {
  return (
    <li>
      <Link to={`/threads/${t.id}`} className={`flex items-start gap-4 px-5 py-4 hover:bg-slate-50 ${t.isPinned ? 'bg-indigo-50/40' : ''}`}>
        <Avatar user={t.author} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-medium text-slate-900">
            {t.isPinned && <Pin className="size-4 shrink-0 text-indigo-600" aria-label="Fijado" />}
            {t.isLocked && <Lock className="size-4 shrink-0 text-amber-600" aria-label="Cerrado" />}
            <span className="truncate">{t.title}</span>
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {fullName(t.author)} · {timeAgo(t.createdAt)}
            {t.lastActivityAt !== t.createdAt && ` · última respuesta ${timeAgo(t.lastActivityAt)}`}
          </p>
        </div>
        <div className="flex shrink-0 gap-4 text-xs text-slate-500">
          <span className="flex items-center gap-1" title="Respuestas">
            <MessageCircle className="size-4" /> {t.repliesCount}
          </span>
          <span className="hidden items-center gap-1 sm:flex" title="Visitas">
            <Eye className="size-4" /> {t.views}
          </span>
        </div>
      </Link>
    </li>
  );
}

// /forums/:id
export default function ForumPage() {
  const { id } = useParams();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const debounced = useDebounce(search.trim(), 300);
  const params = { search: debounced || undefined, page, limit: 20 };

  const { data, isPending, error, refetch, isPlaceholderData } = useQuery({
    queryKey: forumKeys.threads(id, params),
    queryFn: () => forumsApi.threads(id, params),
    placeholderData: keepPreviousData,
  });

  if (isPending) return <Spinner className="py-24" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;

  const { forum } = data;

  return (
    <div className="mx-auto max-w-4xl">
      <CourseAccessGate idOrSlug={forum.courseId}>
        {(course) => (
          <>
            <CourseHeader course={course} backTo={`/courses/${course.slug}/forums`} backLabel="Todos los foros" />
            <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-semibold text-slate-900">
                  {forum.title} {forum.isLocked && <Lock className="size-5 text-amber-600" aria-label="Foro cerrado" />}
                </h2>
                {forum.description && <p className="mt-1 text-sm text-slate-600">{forum.description}</p>}
              </div>
              {forum.canCreateThread && (
                <Button icon={Plus} onClick={() => setCreating(true)}>
                  Nuevo hilo
                </Button>
              )}
            </div>
            {forum.isLocked && (
              <div className="mb-4">
                <Alert type="warning">
                  Este foro está cerrado{course.access.canManage ? ': los estudiantes solo pueden leer.' : '. Puedes leer los hilos, pero no publicar.'}
                </Alert>
              </div>
            )}

            <Card padded={false}>
              <div className="border-b border-slate-100 p-4">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    aria-label="Buscar en el foro"
                    placeholder="Buscar en títulos y mensajes…"
                    className="pl-9"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
              </div>
              {data.data.length === 0 ? (
                <EmptyState
                  icon={MessagesSquare}
                  title={debounced ? 'Sin resultados' : 'Aún no hay hilos'}
                  description={debounced ? 'Prueba con otras palabras.' : forum.canCreateThread ? '¡Abre el primero!' : undefined}
                />
              ) : (
                <ul className={`divide-y divide-slate-100 ${isPlaceholderData ? 'opacity-60' : ''}`}>
                  {data.data.map((t) => (
                    <ThreadRow key={t.id} t={t} />
                  ))}
                </ul>
              )}
            </Card>
            <Pagination meta={data.meta} onPageChange={setPage} />
            <NewThreadModal key={creating ? 'open' : 'closed'} open={creating} onClose={() => setCreating(false)} forumId={forum.id} />
          </>
        )}
      </CourseAccessGate>
    </div>
  );
}
