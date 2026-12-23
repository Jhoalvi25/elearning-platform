import { Outlet } from 'react-router';
import { BookOpenCheck, MessagesSquare, Trophy } from 'lucide-react';
import Logo from '../components/Logo';
import ThemeToggle from '../components/ThemeToggle';

const FEATURES = [
  { icon: BookOpenCheck, text: 'Cursos organizados por unidades y clases' },
  { icon: Trophy, text: 'Actividades, cuestionarios y calificaciones' },
  { icon: MessagesSquare, text: 'Foros para resolver dudas con tu docente' },
];

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen">
      <aside className="relative hidden w-[440px] shrink-0 flex-col justify-between overflow-hidden bg-ink p-10 lg:flex">
        <div className="pointer-events-none absolute -left-24 -top-24 size-96 rounded-full bg-indigo-500/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-20 size-96 rounded-full bg-violet-500/25 blur-3xl" />
        <div className="relative">
          <Logo inverted />
        </div>
        <div>
          <h1 className="relative text-3xl font-semibold leading-tight text-white">Aprende a tu ritmo, desde cualquier lugar.</h1>
          <ul className="relative mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/70">
                <span className="grid size-8 place-items-center rounded-lg bg-white/10">
                  <Icon className="size-4 text-white" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-sm text-white/40">© {new Date().getFullYear()} Aula Virtual</p>
      </aside>

      <main className="relative flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <ThemeToggle className="absolute right-4 top-4" />
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
