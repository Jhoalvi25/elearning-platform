import { GraduationCap } from 'lucide-react';

export default function Logo({ inverted = false }) {
  return (
    <span className={`flex items-center gap-2 text-lg font-bold ${inverted ? 'text-white' : 'text-slate-900'}`}>
      <span className={`rounded-lg p-1.5 ${inverted ? 'bg-white/15' : 'bg-indigo-600'}`}>
        <GraduationCap className="size-5 text-white" />
      </span>
      Aula Virtual
    </span>
  );
}
