import { fullName, timeAgo } from '../../lib/format';
import Avatar from '../ui/Avatar';

const ROLE_BADGE = {
  teacher: { label: 'Docente', cls: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' },
  admin: { label: 'Admin', cls: 'bg-violet-50 text-violet-700 ring-violet-600/20' },
};

// Avatar + nombre + rol (si es docente/admin) + fecha relativa
export default function AuthorLine({ author, date, editedAt, size = 'sm' }) {
  const badge = ROLE_BADGE[author?.role?.name];
  return (
    <div className="flex items-center gap-2.5">
      <Avatar user={author} size={size} />
      <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
        <span className="font-medium text-slate-900">{fullName(author)}</span>
        {badge && <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${badge.cls}`}>{badge.label}</span>}
        <span className="text-xs text-slate-500" title={new Date(date).toLocaleString('es')}>
          {timeAgo(date)}
          {editedAt && ' · editado'}
        </span>
      </div>
    </div>
  );
}
