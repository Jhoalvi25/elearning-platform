import { Link } from 'react-router';
import { LogIn } from 'lucide-react';
import { toast } from 'sonner';
import useAuth from '../../hooks/useAuth';
import useForm from '../../hooks/useForm';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';
import { fullName } from '../../lib/format';

// Cuentas creadas por el seeder del backend (solo se muestran en desarrollo)
const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@elearning.com' },
  { label: 'Docente', email: 'docente@elearning.com' },
  { label: 'Estudiante', email: 'estudiante@elearning.com' },
];
const DEMO_PASSWORD = 'Password123!';

export default function LoginPage() {
  const { login } = useAuth();
  const { field, handleSubmit, formError, submitting, setValues } = useForm({ email: '', password: '' });

  const onSubmit = handleSubmit(
    async ({ email, password }) => {
      const user = await login(email, password);
      toast.success(`¡Hola, ${fullName(user)}!`);
      // GuestRoute redirige automáticamente al detectar la sesión
    },
    ({ email, password }) => ({
      ...(!email && { email: 'Escribe tu email' }),
      ...(!password && { password: 'Escribe tu contraseña' }),
    })
  );

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Inicia sesión</h1>
      <p className="mt-2 text-sm text-slate-500">
        ¿No tienes cuenta?{' '}
        <Link to="/register" className="font-medium text-indigo-600 hover:text-indigo-500">
          Regístrate gratis
        </Link>
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <Input label="Email" type="email" autoComplete="email" autoFocus {...field('email')} />
        <Input label="Contraseña" type="password" autoComplete="current-password" {...field('password')} />
        <Button type="submit" size="lg" icon={LogIn} loading={submitting} className="w-full">
          Entrar
        </Button>
      </form>

      {import.meta.env.DEV && (
        <div className="mt-8 rounded-lg border border-dashed border-slate-300 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Cuentas de prueba (desarrollo)</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <Button
                key={acc.email}
                size="sm"
                variant="secondary"
                onClick={() => setValues({ email: acc.email, password: DEMO_PASSWORD })}
              >
                {acc.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
