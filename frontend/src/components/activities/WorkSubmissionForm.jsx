import { useRef, useState } from 'react';
import { Paperclip, Send, X } from 'lucide-react';
import { formatBytes } from '../../lib/format';
import Input, { Textarea } from '../ui/Input';
import Button from '../ui/Button';
import Alert from '../ui/Alert';

const MAX_FILE_MB = 20;
const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.jpg,.jpeg,.png,.webp,.gif,.mp4,.mp3';

const isUrl = (s) => {
  try {
    return ['http:', 'https:'].includes(new URL(s).protocol);
  } catch {
    return false;
  }
};

// Entrega de una tarea o proyecto: texto, enlace y/o archivo
export default function WorkSubmissionForm({ submitting, onSubmit }) {
  const fileRef = useRef(null);
  const [content, setContent] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  const pickFile = (e) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_FILE_MB * 1024 * 1024) return setError(`El archivo no puede superar ${MAX_FILE_MB} MB`);
    setError('');
    setFile(f);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!content.trim() && !fileUrl.trim() && !file) return setError('Escribe una respuesta, añade un enlace o adjunta un archivo.');
    if (fileUrl.trim() && !isUrl(fileUrl.trim())) return setError('El enlace debe ser una URL válida (https://…)');
    setError('');
    onSubmit({ content: content.trim() || undefined, fileUrl: fileUrl.trim() || undefined, file: file ?? undefined });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && <Alert type="error">{error}</Alert>}
      <Textarea label="Tu respuesta" rows={6} placeholder="Escribe aquí tu entrega o un comentario para el docente…" value={content} onChange={(e) => setContent(e.target.value)} />
      <Input label="Enlace (opcional)" placeholder="https://github.com/… o un documento compartido" value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} />
      <div>
        <span className="mb-1.5 block text-sm font-medium text-slate-700">Archivo (opcional)</span>
        <input ref={fileRef} type="file" accept={ACCEPT} className="hidden" onChange={pickFile} data-testid="submission-file" />
        {file ? (
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm ring-1 ring-slate-200">
            <Paperclip className="size-4 text-slate-500" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="text-slate-500">{formatBytes(file.size)}</span>
            <button type="button" onClick={() => setFile(null)} className="rounded p-1 text-slate-400 hover:text-slate-700" title="Quitar archivo">
              <X className="size-4" />
            </button>
          </div>
        ) : (
          <Button variant="secondary" icon={Paperclip} onClick={() => fileRef.current.click()}>
            Adjuntar archivo
          </Button>
        )}
        <p className="mt-1.5 text-xs text-slate-500">PDF, Office, imágenes, ZIP, TXT… Máximo {MAX_FILE_MB} MB.</p>
      </div>
      <div className="flex justify-end">
        <Button type="submit" icon={Send} loading={submitting}>
          Entregar
        </Button>
      </div>
    </form>
  );
}
