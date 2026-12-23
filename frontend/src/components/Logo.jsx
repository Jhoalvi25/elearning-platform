import { GraduationCap } from 'lucide-react';

export default function Logo({ inverted = false }) {
  return (
    <span className={`flex items-center gap-2.5 text-[17px] font-semibold tracking-tight ${inverted ? 'text-white' : 'text-slate-900'}`}>
      <span className={`grid size-8 place-items-center rounded-lg ${inverted ? 'bg-white/15' : 'bg-gradient-to-br from-indigo-500 to-violet-600'}`}>
        <GraduationCap className="size-[18px] text-white" />
      </span>
      Aula Virtual
    </span>
  );
}
