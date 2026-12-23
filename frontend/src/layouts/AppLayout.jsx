import { Suspense, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { LogOut, Menu, X } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import { NAVIGATION } from '../lib/navigation';
import { ROLE_LABELS, fullName } from '../lib/format';
import Logo from '../components/Logo';
import Avatar from '../components/ui/Avatar';
import Spinner from '../components/ui/Spinner';
import ThemeToggle from '../components/ThemeToggle';

function Sidebar({ onNavigate }) {
  const { role } = useAuth();
  return (
    <nav className="flex flex-1 flex-col gap-0.5 px-3" aria-label="Principal">
      {NAVIGATION[role]?.map(({ to, label, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
              isActive
                ? 'bg-surface text-slate-900 ring-1 ring-slate-200'
                : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon className={`size-[18px] shrink-0 ${isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function UserBox() {
  const { user, role, logout } = useAuth();
  return (
    <div className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-slate-100">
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
    <div className="flex h-full flex-col bg-slate-50">
      <div className="flex h-16 items-center px-5">
        <Logo />
      </div>
      <p className="px-6 pt-2 pb-2 text-xs font-medium uppercase tracking-wider text-slate-400">Menú</p>
      <Sidebar onNavigate={() => setMobileOpen(false)} />
      <div className="space-y-3 p-3">
        <div className="flex items-center justify-between px-3">
          <span className="text-xs font-medium text-slate-500">Apariencia</span>
          <ThemeToggle />
        </div>
        <div className="border-t border-slate-200 pt-3">
          <UserBox />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      {/* Escritorio */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200/70 lg:block">{panel}</aside>

      {/* Móvil */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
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
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-surface/80 px-4 backdrop-blur lg:hidden">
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

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
          <Suspense fallback={<Spinner className="py-24" />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}
