import { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Eye, Lock, LockOpen, MessageCircle, Pencil, Pin, PinOff, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { postsApi, threadsApi } from '../../api/forums';
import { forumKeys, useInvalidateForums } from '../../hooks/useForumQueries';
import useConfirm from '../../hooks/useConfirm';
import CourseAccessGate from '../../components/course/CourseAccessGate';
import CourseHeader from '../../components/course/CourseHeader';
import AuthorLine from '../../components/forum/AuthorLine';
import MarkdownEditor from '../../components/forum/MarkdownEditor';
import PostItem from '../../components/forum/PostItem';
import ReplyForm from '../../components/forum/ReplyForm';
import Markdown from '../../components/Markdown';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import QueryError from '../../components/ui/QueryError';

function ThreadEditor({ thread, onDone }) {
  const invalidate = useInvalidateForums();
  const [title, setTitle] = useState(thread.title);
  const [content, setContent] = useState(thread.content);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (e) => {
    e.preventDefault();
    if (title.trim().length < 3) return setError('El título debe tener al menos 3 caracteres');
    if (!content.trim()) return setError('El mensaje no puede quedar vacío');
    setSaving(true);
    try {
      await threadsApi.update(thread.id, { title: title.trim(), content: content.trim() });
      await invalidate();
      toast.success('Hilo actualizado');
      onDone();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-4">
      {error && <Alert type="error">{error}</Alert>}
      <Input label="Título" value={title} onChange={(e) => setTitle(e.target.value)} />
      <MarkdownEditor label="Mensaje" rows={6} value={content} onChange={setContent} />
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={onDone}>
          Cancelar
        </Button>
        <Button type="submit" size="sm" loading={saving}>
          Guardar
        </Button>
      </div>
    </form>
  );
}

function ThreadView({ thread }) {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const invalidate = useInvalidateForums();
  const [editing, setEditing] = useState(false);
  const p = thread.permissions;
  const highlightId = hash.startsWith('#post-') ? hash.slice(6) : null;

  // Tras responder (o al llegar con #post-ID) se desplaza hasta el mensaje
  useEffect(() => {
    if (highlightId) document.getElementById(`post-${highlightId}`)?.scrollIntoView({ block: 'center' });
  }, [highlightId, thread]);

  const moderate = useMutation({
    mutationFn: (payload) => threadsApi.moderate(thread.id, payload),
    onSuccess: async (t, payload) => {
      await invalidate();
      if ('isPinned' in payload) toast.success(t.isPinned ? 'Hilo fijado arriba' : 'Hilo desfijado');
      else toast.success(t.isLocked ? 'Hilo cerrado' : 'Hilo reabierto');
    },
    onError: (err) => toast.error(err.message),
  });

  const removeThread = async () => {
    const ok = await confirm({
      title: '¿Eliminar el hilo?',
      description: 'Se borrará con todas sus respuestas. No se puede deshacer.',
      confirmText: 'Eliminar hilo',
      danger: true,
    });
    if (!ok) return;
    try {
      await threadsApi.remove(thread.id);
      await invalidate();
      toast.success('Hilo eliminado');
      navigate(`/forums/${thread.forum.id}`, { replace: true });
    } catch (err) {
      toast.error(err.message, { duration: 8000 });
    }
  };

  const actions = {
    reply: async (content, parentId) => {
      const post = await threadsApi.reply(thread.id, { content, parentId });
      await invalidate();
      toast.success('Respuesta publicada');
      navigate(`#post-${post.id}`, { replace: true });
    },
    edit: async (post, content) => {
      await postsApi.update(post.id, { content });
      await invalidate();
      toast.success('Mensaje editado');
    },
    remove: async (post) => {
      const ok = await confirm({
        title: '¿Eliminar el mensaje?',
        description: post.replies.length ? 'Tiene respuestas: se mostrará como «Mensaje eliminado» para conservarlas.' : 'Se borrará definitivamente.',
        confirmText: 'Eliminar',
        danger: true,
      });
      if (!ok) return;
      try {
        await postsApi.remove(post.id);
        await invalidate();
        toast.success('Mensaje eliminado');
      } catch (err) {
        toast.error(err.message);
      }
    },
  };

  const closedReason = thread.forum.isLocked ? 'El foro está cerrado.' : thread.isLocked ? 'Este hilo está cerrado.' : null;

  return (
    <div className="space-y-6">
      <article className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
        {editing ? (
          <ThreadEditor thread={thread} onDone={() => setEditing(false)} />
        ) : (
          <>
            <div className="mb-3 flex flex-wrap items-center gap-2">
              {thread.isPinned && (
                <Badge color="indigo">
                  <Pin className="mr-1 inline size-3" />
                  Fijado
                </Badge>
              )}
              {thread.isLocked && (
                <Badge color="amber">
                  <Lock className="mr-1 inline size-3" />
                  Cerrado
                </Badge>
              )}
            </div>
            <h2 className="mb-4 text-2xl font-semibold tracking-tight text-slate-900">{thread.title}</h2>
            <AuthorLine author={thread.author} date={thread.createdAt} editedAt={thread.editedAt} size="md" />
            <div className="mt-4">
              <Markdown>{thread.content}</Markdown>
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="flex items-center gap-4 text-sm text-slate-500">
                <span className="flex items-center gap-1">
                  <MessageCircle className="size-4" /> {thread.repliesCount} respuesta(s)
                </span>
                <span className="flex items-center gap-1">
                  <Eye className="size-4" /> {thread.views} visita(s)
                </span>
              </p>
              <div className="flex flex-wrap gap-2">
                {p.canModerate && (
                  <>
                    <Button variant="secondary" size="sm" icon={thread.isPinned ? PinOff : Pin} disabled={moderate.isPending} onClick={() => moderate.mutate({ isPinned: !thread.isPinned })}>
                      {thread.isPinned ? 'Desfijar' : 'Fijar'}
                    </Button>
                    <Button variant="secondary" size="sm" icon={thread.isLocked ? LockOpen : Lock} disabled={moderate.isPending} onClick={() => moderate.mutate({ isLocked: !thread.isLocked })}>
                      {thread.isLocked ? 'Reabrir' : 'Cerrar hilo'}
                    </Button>
                  </>
                )}
                {p.canEdit && (
                  <Button variant="secondary" size="sm" icon={Pencil} onClick={() => setEditing(true)}>
                    Editar
                  </Button>
                )}
                {p.canDelete && (
                  <Button variant="ghost" size="sm" icon={Trash2} className="text-red-600" onClick={removeThread}>
                    Eliminar
                  </Button>
                )}
              </div>
            </div>
          </>
        )}
      </article>

      <section>
        <h3 className="mb-3 text-base font-semibold text-slate-900">Respuestas</h3>
        {thread.posts.length === 0 ? (
          <p className="text-sm text-slate-500">Nadie ha respondido todavía.</p>
        ) : (
          <ul className="space-y-3">
            {thread.posts.map((post) => (
              <PostItem key={post.id} post={post} actions={actions} highlightId={highlightId} />
            ))}
          </ul>
        )}
      </section>

      {p.canReply ? (
        <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h3 className="mb-3 text-sm font-semibold text-slate-900">Tu respuesta</h3>
          <ReplyForm placeholder="Escribe tu respuesta…" onSubmit={(content) => actions.reply(content, null)} />
          {closedReason && <p className="mt-2 text-xs text-amber-700">{closedReason} Como docente puedes seguir respondiendo.</p>}
        </section>
      ) : (
        closedReason && <Alert type="warning">{closedReason} No se admiten nuevas respuestas.</Alert>
      )}
    </div>
  );
}

// /threads/:id
export default function ThreadPage() {
  const { id } = useParams();
  const { data: thread, isPending, error, refetch } = useQuery({ queryKey: forumKeys.thread(id), queryFn: () => threadsApi.get(id) });

  if (isPending) return <Spinner className="py-24" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;

  return (
    <div className="mx-auto max-w-4xl">
      <CourseAccessGate idOrSlug={thread.course.id}>
        {(course) => (
          <>
            <CourseHeader course={course} backTo={`/forums/${thread.forum.id}`} backLabel={thread.forum.title} />
            <ThreadView thread={thread} />
          </>
        )}
      </CourseAccessGate>
    </div>
  );
}
