import { useState } from 'react';
import { CornerDownRight, Pencil, Reply, Trash2 } from 'lucide-react';
import AuthorLine from './AuthorLine';
import ReplyForm from './ReplyForm';
import Markdown from '../Markdown';

const MAX_INDENT = 3; // a partir de aquí las respuestas no se sangran más

/**
 * Un mensaje del hilo con sus respuestas (recursivo).
 * actions: { reply(content, parentId), edit(post, content), remove(post) } → promesas
 */
export default function PostItem({ post, depth = 0, actions, highlightId, parentAuthor }) {
  const [mode, setMode] = useState(null); // 'reply' | 'edit'
  const { canReply, canEdit, canDelete } = post.permissions;
  const highlighted = String(post.id) === String(highlightId);

  return (
    <li>
      <article
        id={`post-${post.id}`}
        className={`scroll-mt-6 rounded-xl p-4 ring-1 transition ${
          post.isDeleted ? 'bg-slate-50 ring-slate-200' : highlighted ? 'bg-indigo-50/50 ring-2 ring-indigo-300' : 'bg-white shadow-sm ring-slate-200'
        }`}
      >
        {post.isDeleted ? (
          <p className="text-sm italic text-slate-400">Mensaje eliminado</p>
        ) : (
          <>
            <AuthorLine author={post.author} date={post.createdAt} editedAt={post.editedAt} />
            {depth >= MAX_INDENT && parentAuthor && (
              <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                <CornerDownRight className="size-3.5" /> en respuesta a {parentAuthor.firstName}
              </p>
            )}
            {mode === 'edit' ? (
              <div className="mt-3">
                <ReplyForm
                  initialValue={post.content}
                  submitLabel="Guardar"
                  autoFocus
                  onCancel={() => setMode(null)}
                  onSubmit={async (content) => {
                    await actions.edit(post, content);
                    setMode(null);
                  }}
                />
              </div>
            ) : (
              <div className="mt-2">
                <Markdown>{post.content}</Markdown>
              </div>
            )}
            {mode !== 'edit' && (canReply || canEdit || canDelete) && (
              <div className="mt-2 flex gap-1">
                {canReply && (
                  <button type="button" onClick={() => setMode(mode === 'reply' ? null : 'reply')} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                    <Reply className="size-3.5" /> Responder
                  </button>
                )}
                {canEdit && (
                  <button type="button" onClick={() => setMode('edit')} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800">
                    <Pencil className="size-3.5" /> Editar
                  </button>
                )}
                {canDelete && (
                  <button type="button" onClick={() => actions.remove(post)} className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600">
                    <Trash2 className="size-3.5" /> Eliminar
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </article>

      {mode === 'reply' && (
        <div className={`mt-3 ${depth < MAX_INDENT ? 'ml-6 sm:ml-10' : ''}`}>
          <ReplyForm
            autoFocus
            placeholder={`Responder a ${post.author.firstName}…`}
            onCancel={() => setMode(null)}
            onSubmit={async (content) => {
              await actions.reply(content, post.id);
              setMode(null);
            }}
          />
        </div>
      )}

      {post.replies.length > 0 && (
        <ul className={`mt-3 space-y-3 ${depth < MAX_INDENT ? 'ml-6 border-l-2 border-slate-100 pl-4 sm:ml-10' : ''}`}>
          {post.replies.map((r) => (
            <PostItem key={r.id} post={r} depth={depth + 1} actions={actions} highlightId={highlightId} parentAuthor={post.author} />
          ))}
        </ul>
      )}
    </li>
  );
}
