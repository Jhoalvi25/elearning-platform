import { Outlet } from 'react-router';
import { BookOpenCheck, MessagesSquare, Trophy } from 'lucide-react';
import Logo from '../components/Logo';

const FEATURES = [
  { icon: BookOpenCheck, text: 'Cursos organizados por unidades y clases' },
  { icon: Trophy, text: 'Actividades, cuestionarios y calificaciones' },
  { icon: MessagesSquare, text: 'Foros para resolver dudas con tu docente' },
];

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-[420px] shrink-0 flex-col justify-between bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-600 p-10 lg:flex">
        <Logo inverted />
        <div>
          <h1 className="text-3xl font-semibold leading-tight text-white">Aprende a tu ritmo, desde cualquier lugar.</h1>
          <ul className="mt-8 space-y-4">
            {FEATURES.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-indigo-100">
                <Icon className="size-5 shrink-0 text-white" />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-indigo-200">© {new Date().getFullYear()} Aula Virtual</p>
      </aside>

      <main className="flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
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
