import { useState } from 'react';
import { Download, ExternalLink, FileText, Film, Link2, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { materialsApi } from '../api/content';
import { formatBytes } from '../lib/format';

const ICONS = { pdf: FileText, video: Film, link: Link2, file: FileText, other: FileText };

/**
 * Lista de materiales de una clase.
 *  - Enlaces externos: se abren en otra pestaña.
 *  - Archivos: se pide a la API un enlace firmado temporal y se descarga.
 *  - onDelete (opcional): muestra el botón de borrar (vista del docente).
 */
export default function MaterialsList({ materials, onDelete, deletingId }) {
  const [downloading, setDownloading] = useState(null);

  const download = async (material) => {
    setDownloading(material.id);
    try {
      const { url } = await materialsApi.download(material.id);
      window.location.assign(url); // el servidor responde como adjunto: descarga sin salir de la página
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(null);
    }
  };

  if (!materials?.length) return null;

  return (
    <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
      {materials.map((m) => {
        const Icon = ICONS[m.type] ?? FileText;
        const isFile = Boolean(m.storagePath);
        return (
          <li key={m.id} className="flex items-center gap-3 px-4 py-3">
            <div className="rounded-lg bg-slate-100 p-2">
              <Icon className="size-4 text-slate-500" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-slate-900">{m.title}</p>
              <p className="truncate text-xs text-slate-500">
                {isFile ? `${m.fileName} · ${formatBytes(m.fileSize)}` : m.url}
              </p>
            </div>
            {isFile ? (
              <button
                type="button"
                onClick={() => download(m)}
                disabled={downloading === m.id}
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
              >
                {downloading === m.id ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
                Descargar
              </button>
            ) : (
              <a
                href={m.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
              >
                <ExternalLink className="size-4" /> Abrir
              </a>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(m)}
                disabled={deletingId === m.id}
                title="Eliminar material"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
              >
                {deletingId === m.id ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                <span className="sr-only">Eliminar {m.title}</span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
