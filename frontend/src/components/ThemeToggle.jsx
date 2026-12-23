import { Monitor, Moon, Sun } from 'lucide-react';
import { setTheme, useTheme } from '../lib/theme';

const OPTIONS = [
  { value: 'light', label: 'Tema claro', icon: Sun },
  { value: 'dark', label: 'Tema oscuro', icon: Moon },
  { value: 'system', label: 'Tema del sistema', icon: Monitor },
];

// Selector segmentado de tema (claro / oscuro / sistema)
export default function ThemeToggle({ className = '' }) {
  const { preference } = useTheme();
  return (
    <div role="radiogroup" aria-label="Tema" className={`inline-flex rounded-lg bg-slate-100 p-0.5 ${className}`}>
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = preference === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value)}
            className={`rounded-md p-1.5 transition ${
              active ? 'bg-surface text-slate-900 ring-1 ring-slate-200' : 'text-slate-400 hover:text-slate-700'
            }`}
          >
            <Icon className="size-4" />
          </button>
        );
      })}
    </div>
  );
}
