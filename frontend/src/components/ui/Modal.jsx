import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

const SIZES = { md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

/**
 * Ventana modal basada en <dialog> nativo: gestiona el foco, la tecla Esc
 * y el fondo oscuro sin librerías.
 */
export default function Modal({ open, onClose, title, description, children, footer, size = 'md' }) {
  const ref = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault(); // Esc: dejamos que el padre decida
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()} // clic fuera
      className={`w-[calc(100%-2rem)] ${SIZES[size]} m-auto rounded-2xl border border-slate-200 bg-surface p-0 text-slate-800 shadow-2xl shadow-black/10 backdrop:bg-black/40 backdrop:backdrop-blur-[2px]`}
    >
      {open && (
        <div className="flex max-h-[85vh] flex-col">
          <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
              {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
            </div>
            <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
              <X className="size-5" />
              <span className="sr-only">Cerrar</span>
            </button>
          </header>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer && <footer className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
