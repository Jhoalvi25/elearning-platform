import { Suspense, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { LogOut, Menu, X } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { NAVIGATION } from '../lib/navigation';
import { ROLE_LABELS, fullName } from '../lib/format';
import Logo from '../components/Logo';
import Avatar from '../components/ui/Avatar';
import Spinner from '../components/ui/Spinner';

function Sidebar({ onNavigate }) {
  const { role } = useAuth();
  return (
    <nav className="flex flex-1 flex-col gap-1 px-3" aria-label="Principal">
      {NAVIGATION[role]?.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`
          }
        >
          <Icon className="size-5 shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

function UserBox() {
  const { user, role, logout } = useAuth();
  return (
    <div className="flex items-center gap-3 border-t border-slate-200 p-4">
      <Avatar user={user} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-slate-900">{fullName(user)}</p>
        <p className="text-xs text-slate-500">{ROLE_LABELS[role]}</p>
      </div>
      <button
        type="button"
        onClick={() => logout()}
        title="Cerrar sesión"
        className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
      >
        <LogOut className="size-4" />
        <span className="sr-only">Cerrar sesión</span>
      </button>
    </div>
  );
}

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const panel = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 items-center px-6">
        <Logo />
      </div>
      <Sidebar onNavigate={() => setMobileOpen(false)} />
      <UserBox />
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Escritorio */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 lg:block">{panel}</aside>

      {/* Móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 shadow-xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X className="size-5" />
              <span className="sr-only">Cerrar menú</span>
            </button>
            {panel}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/80 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          >
            <Menu className="size-5" />
            <span className="sr-only">Abrir menú</span>
          </button>
          <Logo />
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          <Suspense fallback={<Spinner className="py-24" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
