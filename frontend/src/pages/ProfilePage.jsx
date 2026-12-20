import { useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Camera, KeyRound, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { authApi } from '../api/auth';
import useAuth from '../hooks/useAuth';
import useForm from '../hooks/useForm';
import { ROLE_LABELS, formatDate, fullName } from '../lib/format';
import PageHeader from '../components/PageHeader';
import Card from '../components/ui/Card';
import Avatar from '../components/ui/Avatar';
import Button from '../components/ui/Button';
import Input, { Textarea } from '../components/ui/Input';
import Alert from '../components/ui/Alert';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const MAX_IMAGE_MB = 2;

function AvatarSection() {
  const { user, setUser } = useAuth();
  const inputRef = useRef(null);

  const upload = useMutation({
    mutationFn: authApi.uploadAvatar,
    onSuccess: (updated) => {
      setUser(updated);
      toast.success('Foto de perfil actualizada');
    },
    onError: (err) => toast.error(err.message),
  });

  const remove = useMutation({
    mutationFn: authApi.removeAvatar,
    onSuccess: (updated) => {
      setUser(updated);
      toast.success('Foto de perfil eliminada');
    },
    onError: (err) => toast.error(err.message),
  });

  const onFile = (e) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (!file) return;
    // Validación previa (el backend vuelve a validar)
    if (!IMAGE_TYPES.includes(file.type)) return toast.error('Formato no permitido. Usa JPG, PNG, WEBP o GIF.');
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) return toast.error(`La imagen no puede superar ${MAX_IMAGE_MB} MB`);
    upload.mutate(file);
  };

  return (
    <Card title="Foto de perfil">
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <Avatar user={user} size="lg" />
        <div className="text-center sm:text-left">
          <p className="font-semibold text-slate-900">{fullName(user)}</p>
          <p className="text-sm text-slate-500">
            {user.email} · {ROLE_LABELS[user.role.name]}
          </p>
          <p className="text-xs text-slate-400">Miembro desde {formatDate(user.createdAt)}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
            <input ref={inputRef} type="file" accept={IMAGE_TYPES.join(',')} className="hidden" onChange={onFile} />
            <Button size="sm" variant="secondary" icon={Camera} loading={upload.isPending} onClick={() => inputRef.current.click()}>
              {user.avatarUrl ? 'Cambiar foto' : 'Subir foto'}
            </Button>
            {user.avatarUrl && (
              <Button size="sm" variant="ghost" icon={Trash2} loading={remove.isPending} onClick={() => remove.mutate()}>
                Quitar
              </Button>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-400">JPG, PNG, WEBP o GIF. Máximo {MAX_IMAGE_MB} MB.</p>
        </div>
      </div>
    </Card>
  );
}

function PersonalDataSection() {
  const { user, setUser } = useAuth();
  const { field, handleSubmit, formError, submitting } = useForm({
    firstName: user.firstName,
    lastName: user.lastName,
    bio: user.bio ?? '',
  });

  const onSubmit = handleSubmit(
    async ({ firstName, lastName, bio }) => {
      setUser(await authApi.updateMe({ firstName: firstName.trim(), lastName: lastName.trim(), bio: bio.trim() || null }));
      toast.success('Datos actualizados');
    },
    ({ firstName, lastName }) => ({
      ...(!firstName.trim() && { firstName: 'El nombre es obligatorio' }),
      ...(!lastName.trim() && { lastName: 'El apellido es obligatorio' }),
    })
  );

  return (
    <Card title="Datos personales" description="El email y el rol solo los puede cambiar un administrador.">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Nombre" {...field('firstName')} />
          <Input label="Apellido" {...field('lastName')} />
        </div>
        <Input label="Email" value={user.email} disabled readOnly />
        <Textarea label="Sobre mí" rows={3} placeholder="Cuéntanos algo sobre ti…" {...field('bio')} />
        <div className="flex justify-end">
          <Button type="submit" icon={Save} loading={submitting}>
            Guardar cambios
          </Button>
        </div>
      </form>
    </Card>
  );
}

function PasswordSection() {
  const { field, handleSubmit, formError, submitting, reset } = useForm({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const onSubmit = handleSubmit(
    async ({ currentPassword, newPassword }) => {
      await authApi.changePassword({ currentPassword, newPassword });
      reset();
      toast.success('Contraseña actualizada');
    },
    ({ currentPassword, newPassword, confirmPassword }) => {
      const errors = {};
      if (!currentPassword) errors.currentPassword = 'Escribe tu contraseña actual';
      if (newPassword.length < 8) errors.newPassword = 'Mínimo 8 caracteres';
      else if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) errors.newPassword = 'Debe tener al menos una letra y un número';
      if (confirmPassword !== newPassword) errors.confirmPassword = 'Las contraseñas no coinciden';
      return errors;
    }
  );

  return (
    <Card title="Cambiar contraseña">
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {formError && <Alert type="error">{formError}</Alert>}
        <Input label="Contraseña actual" type="password" autoComplete="current-password" {...field('currentPassword')} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Input label="Nueva contraseña" type="password" autoComplete="new-password" {...field('newPassword')} />
          <Input label="Repite la nueva contraseña" type="password" autoComplete="new-password" {...field('confirmPassword')} />
        </div>
        <div className="flex justify-end">
          <Button type="submit" icon={KeyRound} loading={submitting}>
            Actualizar contraseña
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Mi perfil" description="Gestiona tu información personal y tu contraseña." />
      <div className="space-y-6">
        <AvatarSection />
        <PersonalDataSection />
        <PasswordSection />
      </div>
    </>
  );
}
