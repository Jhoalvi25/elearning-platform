// Estilos compartidos por los campos de formulario (Input, Textarea, Select)
export const base =
  'block w-full rounded-lg border-0 bg-surface px-3 py-2 text-sm text-slate-900 ring-1 ring-inset placeholder:text-slate-400 transition-shadow focus:ring-2 focus:ring-inset disabled:bg-slate-50 disabled:text-slate-500';

export const ringFor = (error) => (error ? 'ring-red-300 focus:ring-red-500' : 'ring-slate-200 hover:ring-slate-300 focus:ring-indigo-500');
