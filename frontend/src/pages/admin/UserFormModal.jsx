import { useState } from 'react';
import { Copy, Eye, EyeOff, Wand2 } from 'lucide-react';
import { toast } from 'sonner';
import { usersApi } from '../../api/users';
import useForm from '../../hooks/useForm';
import { ROLE_LABELS } from '../../lib/format';
import { generatePassword, passwordError } from '../../lib/password';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Alert from '../../components/ui/Alert';

const ROLE_OPTIONS = ['student', 'teacher', 'admin'].map((value) => ({ value, label: ROLE_LABELS[value] }));
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Crear (sin user) o editar un usuario. isSelf: el admin editándose a sí mismo
 * (no puede quitarse el rol de administrador).
 */
export default function UserFormModal({ open, onClose, user, isSelf, onSaved }) {
  const [showPassword, setShowPassword] = useState(false);
  const { values, setValues, field, handleSubmit, formError, submitting } = useForm({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
    email: user?.email ?? '',
    role: user?.role?.name ?? 'student',
    password: '',
  });

  const validate = (v) => {
    const errors = {};
    if (!v.firstName.trim()) errors.firstName = 'El nombre es obligatorio';
    if (!v.lastName.trim()) errors.lastName = 'El apellido es obligatorio';
    if (!EMAIL_RE.test(v.email.trim())) errors.email = 'Email inválido';
    // Al editar, la contraseña es opcional (vacía = no cambiarla)
    if (!user || v.password) {
      const err = passwordError(v.password);
      if (err) errors.password = err;
    }
    return errors;
  };

  const onSubmit = handleSubmit(async (v) => {
    const payload = {
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      email: v.email.trim().toLowerCase(),
      ...(!isSelf && { role: v.role }),
      ...(v.password && { password: v.password }),
    };
    const saved = user ? await usersApi.update(user.id, payload) : await usersApi.create(payload);
    toast.success(user ? 'Usuario actualizado' : 'Usuario creado');
    await onSaved?.(saved);
    onClose();
  }, validate);

  const generate = () => {
    setValues((v) => ({ ...v, password: generatePassword() }));
    setShowPassword(true);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(values.password);
      toast.success('Contraseña copiada');
    } catch {
      toast.error('No se pudo copiar; selecciónala y cópiala a mano');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={user ? 'Editar usuario' : 'Nuevo usuario'}
      description={user ? user.email : 'Comparte la contraseña inicial con la persona; podrá cambiarla desde su perfil.'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="user-form" loading={submitting}>
            {user ? 'Guardar' : 'Crear usuario'}
          </Button>
        </>
      }
    >
      <form id="user-form" onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Nombre" autoComplete="off" {...field('firstName')} />
          <Input label="Apellido" autoComplete="off" {...field('lastName')} />
        </div>
        <Input label="Email" type="email" autoComplete="off" {...field('email')} />
        <Select
          label="Rol"
          options={ROLE_OPTIONS}
          disabled={isSelf}
          hint={isSelf ? 'No puedes cambiar tu propio rol.' : user?.role?.name === 'teacher' ? 'Un docente con cursos no puede cambiar de rol hasta reasignarlos.' : undefined}
          {...field('role')}
        />
        <div>
          <Input
            label={user ? 'Nueva contraseña (opcional)' : 'Contraseña'}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            hint={user ? 'Déjala vacía para mantener la actual.' : 'Mínimo 8 caracteres, con letras y números.'}
            {...field('password')}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="ghost" size="sm" icon={Wand2} onClick={generate}>
              Generar segura
            </Button>
            <Button variant="ghost" size="sm" icon={showPassword ? EyeOff : Eye} onClick={() => setShowPassword((s) => !s)}>
              {showPassword ? 'Ocultar' : 'Mostrar'}
            </Button>
            {values.password && (
              <Button variant="ghost" size="sm" icon={Copy} onClick={copy}>
                Copiar
              </Button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
}
