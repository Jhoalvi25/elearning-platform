import { Link } from 'react-router';
import { UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import useAuth from '../../hooks/useAuth';
import useForm from '../../hooks/useForm';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

// Mismas reglas que el backend, para avisar antes de enviar
const validate = ({ firstName, lastName, email, password, confirmPassword }) => {
  const errors = {};
  if (!firstName.trim()) errors.firstName = 'El nombre es obligatorio';
  if (!lastName.trim()) errors.lastName = 'El apellido es obligatorio';
  if (!/^\S+@\S+\.\S+$/.test(email)) errors.email = 'Email inválido';
  if (password.length < 8) errors.password = 'Mínimo 8 caracteres';
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = 'Debe tener al menos una letra y un número';
  if (confirmPassword !== password) errors.confirmPassword = 'Las contraseñas no coinciden';
  return errors;
};

export default function RegisterPage() {
  const { register } = useAuth();
  const { field, handleSubmit, formError, submitting } = useForm({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const onSubmit = handleSubmit(async ({ confirmPassword: _c, ...payload }) => {
    await register(payload);
    toast.success('¡Cuenta creada! Bienvenido/a a Aula Virtual');
  }, validate);

  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Crea tu cuenta</h1>
      <p className="mt-2 text-sm text-slate-500">
        ¿Ya tienes cuenta?{' '}
        <Link to="/login" className="font-medium text-indigo-600 hover:text-indigo-500">
          Inicia sesión
        </Link>
      </p>

      <form onSubmit={onSubmit} className="mt-8 space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Nombre" autoComplete="given-name" autoFocus {...field('firstName')} />
          <Input label="Apellido" autoComplete="family-name" {...field('lastName')} />
        </div>
        <Input label="Email" type="email" autoComplete="email" {...field('email')} />
        <Input
          label="Contraseña"
          type="password"
          autoComplete="new-password"
          hint="Mínimo 8 caracteres, con letras y números"
          {...field('password')}
        />
        <Input label="Repite la contraseña" type="password" autoComplete="new-password" {...field('confirmPassword')} />
        <Button type="submit" size="lg" icon={UserPlus} loading={submitting} className="w-full">
          Crear cuenta
        </Button>
        <p className="text-center text-xs text-slate-500">Las cuentas nuevas se crean como estudiante.</p>
      </form>
    </>
  );
}
