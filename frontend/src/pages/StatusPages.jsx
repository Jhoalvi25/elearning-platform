import { Link } from 'react-router';
import { Compass, ServerCrash, ShieldAlert } from 'lucide-react';
import useAuth from '../hooks/useAuth';
import Button from '../components/ui/Button';

function StatusPage({ icon: Icon, code, title, description, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <div className="rounded-full bg-indigo-50 p-4">
        <Icon className="size-8 text-indigo-600" />
      </div>
      {code && <p className="mt-6 text-sm font-semibold text-indigo-600">{code}</p>}
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">{description}</p>
      <div className="mt-8">{children}</div>
    </div>
  );
}

const HomeButton = () => (
  <Link to="/">
    <Button>Volver al inicio</Button>
  </Link>
);

export function NotFoundPage() {
  return (
    <StatusPage icon={Compass} code="404" title="Página no encontrada" description="La página que buscas no existe o fue movida.">
      <HomeButton />
    </StatusPage>
  );
}

export function ForbiddenPage() {
  return (
    <StatusPage icon={ShieldAlert} code="403" title="Acceso denegado" description="Tu rol no tiene permiso para ver esta página.">
      <HomeButton />
    </StatusPage>
  );
}

// El token existe pero el servidor no responde (backend apagado, sin red…)
export function OfflinePage() {
  const { retry, logout } = useAuth();
  return (
    <StatusPage
      icon={ServerCrash}
      title="No se pudo conectar con el servidor"
      description="Comprueba tu conexión o que la API esté en marcha, y vuelve a intentarlo."
    >
      <div className="flex gap-2">
        <Button onClick={retry}>Reintentar</Button>
        <Button variant="secondary" onClick={() => logout()}>
          Cerrar sesión
        </Button>
      </div>
    </StatusPage>
  );
}
