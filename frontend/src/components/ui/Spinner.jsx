import { Loader2 } from 'lucide-react';

export default function Spinner({ label = 'Cargando…', className = '' }) {
  return (
    <div role="status" className={`flex items-center justify-center gap-2 py-8 text-sm text-slate-500 ${className}`}>
      <Loader2 className="size-5 animate-spin text-indigo-600" />
      {label}
    </div>
  );
}

export function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <Spinner />
    </div>
  );
}
