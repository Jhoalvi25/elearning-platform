import { useId, useState } from 'react';
import { Eye, Pencil } from 'lucide-react';
import Markdown from '../Markdown';
import { base, ringFor } from '../ui/fieldStyles';

// Área de texto con pestaña de vista previa Markdown
export default function MarkdownEditor({ label, value, onChange, error, rows = 5, placeholder, autoFocus }) {
  const id = useId();
  const [preview, setPreview] = useState(false);
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        {label ? (
          <label htmlFor={id} className="text-sm font-medium text-slate-700">
            {label}
          </label>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={() => setPreview((p) => !p)}
          className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          {preview ? <Pencil className="size-3.5" /> : <Eye className="size-3.5" />}
          {preview ? 'Editar' : 'Vista previa'}
        </button>
      </div>
      {preview ? (
        <div className="min-h-24 rounded-lg p-3 ring-1 ring-slate-200">
          {value.trim() ? <Markdown>{value}</Markdown> : <p className="text-sm text-slate-400">Nada que mostrar todavía.</p>}
        </div>
      ) : (
        <textarea
          id={id}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoFocus={autoFocus}
          aria-invalid={Boolean(error)}
          className={`${base} ${ringFor(error)}`}
        />
      )}
      {error ? (
        <p className="mt-1.5 text-sm text-red-600">{error}</p>
      ) : (
        <p className="mt-1.5 text-xs text-slate-500">Admite Markdown: **negrita**, listas, `código`, enlaces…</p>
      )}
    </div>
  );
}
