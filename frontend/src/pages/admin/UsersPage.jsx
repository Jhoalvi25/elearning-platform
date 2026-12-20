import { useState } from 'react';
import { useSearchParams } from 'react-router';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Search, Trash2, UserCheck, UserPlus, Users, UserX } from 'lucide-react';
import { toast } from 'sonner';
import { usersApi } from '../../api/users';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import useDebounce from '../../hooks/useDebounce';
import { ROLE_LABELS, formatDate, fullName, timeAgo } from '../../lib/format';
import PageHeader from '../../components/PageHeader';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Button from '../../components/ui/Button';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';
import UserFormModal from './UserFormModal';

const ROLE_COLORS = { admin: 'red', teacher: 'indigo', student: 'green' };
const ROLE_FILTERS = [
  { value: '', label: 'Todos los roles' },
  ...['student', 'teacher', 'admin'].map((r) => ({ value: r, label: ROLE_LABELS[r] })),
];
const STATUS_FILTERS = [
  { value: '', label: 'Todos los estados' },
  { value: 'true', label: 'Activos' },
  { value: 'false', label: 'Desactivados' },
];

function activityText(u) {
  if (u.role.name === 'teacher') return `${u.coursesCount} curso(s) impartido(s)`;
  if (u.role.name === 'student') return `${u.enrollmentsCount} inscripción(es)`;
  return '—';
}

function RowButton({ icon: Icon, label, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      title={label}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg p-1.5 text-slate-400 disabled:cursor-not-allowed disabled:opacity-30 ${
        danger ? 'hover:bg-red-50 hover:text-red-600' : 'hover:bg-slate-100 hover:text-slate-700'
      }`}
    >
      <Icon className="size-4" />
      <span className="sr-only">{label}</span>
    </button>
  );
}

// /admin/users — los filtros de rol y estado viven en la URL (?role=teacher&active=false)
export default function UsersPage() {
  const { user: me, setUser } = useAuth();
  const confirm = useConfirm();
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const role = searchParams.get('role') ?? '';
  const active = searchParams.get('active') ?? '';
  const page = Number(searchParams.get('page')) || 1;
  const [search, setSearch] = useState('');
  const debounced = useDebounce(search.trim(), 300);
  const [modal, setModal] = useState(null); // { user? }

  const setParam = (key, value) =>
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        if (key !== 'page') next.delete('page');
        return next;
      },
      { replace: true }
    );

  const params = { search: debounced || undefined, role: role || undefined, isActive: active || undefined, page, limit: 15 };
  const { data, isPending, error, refetch, isPlaceholderData } = useQuery({
    queryKey: ['users', 'admin', params],
    queryFn: () => usersApi.list(params),
    placeholderData: keepPreviousData,
  });

  const invalidate = () =>
    Promise.all([queryClient.invalidateQueries({ queryKey: ['users'] }), queryClient.invalidateQueries({ queryKey: ['stats'] })]);

  const run = useMutation({
    mutationFn: (fn) => fn(),
    onSuccess: () => invalidate(),
    onError: (err) => toast.error(err.message, { duration: 8000 }),
  });

  const toggleStatus = async (u) => {
    if (u.isActive) {
      const ok = await confirm({
        title: `¿Desactivar a ${fullName(u)}?`,
        description: 'No podrá iniciar sesión y perderá el acceso de inmediato. Sus datos se conservan y puedes reactivarla cuando quieras.',
        confirmText: 'Desactivar',
        danger: true,
      });
      if (!ok) return;
    }
    run.mutate(async () => {
      await usersApi.setStatus(u.id, !u.isActive);
      toast.success(u.isActive ? 'Cuenta desactivada' : 'Cuenta reactivada');
    });
  };

  const remove = async (u) => {
    const extra =
      u.role.name === 'student' && u.enrollmentsCount > 0
        ? ` Se borrarán también sus ${u.enrollmentsCount} inscripción(es), entregas y calificaciones.`
        : '';
    const ok = await confirm({
      title: `¿Eliminar a ${fullName(u)}?`,
      description: `Esta acción no se puede deshacer.${extra} Si solo quieres impedir el acceso, desactiva la cuenta.`,
      confirmText: 'Eliminar definitivamente',
      danger: true,
    });
    if (ok) run.mutate(async () => (await usersApi.remove(u.id), toast.success('Usuario eliminado')));
  };

  const rows = data?.data ?? [];

  return (
    <>
      <PageHeader
        title="Usuarios"
        description={data ? `${data.meta.total} usuario(s)` : 'Gestiona cuentas, roles y accesos.'}
        actions={
          <Button icon={UserPlus} onClick={() => setModal({})}>
            Nuevo usuario
          </Button>
        }
      />

      <Card padded={false}>
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-[1fr_12rem_12rem]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              aria-label="Buscar usuarios"
              placeholder="Buscar por nombre o email…"
              className="pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setParam('page', '');
              }}
            />
          </div>
          <Select aria-label="Filtrar por rol" options={ROLE_FILTERS} value={role} onChange={(e) => setParam('role', e.target.value)} />
          <Select aria-label="Filtrar por estado" options={STATUS_FILTERS} value={active} onChange={(e) => setParam('active', e.target.value)} />
        </div>

        {isPending ? (
          <Spinner className="py-16" />
        ) : error ? (
          <div className="p-5">
            <QueryError error={error} onRetry={refetch} />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Users} title="Sin resultados" description="Ningún usuario coincide con los filtros." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Usuario</th>
                  <th className="px-5 py-3 font-medium">Rol</th>
                  <th className="px-5 py-3 font-medium">Actividad</th>
                  <th className="px-5 py-3 font-medium">Estado</th>
                  <th className="px-5 py-3 font-medium">Último acceso</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 ${isPlaceholderData ? 'opacity-60' : ''}`}>
                {rows.map((u) => {
                  const isSelf = u.id === me.id;
                  return (
                    <tr key={u.id} className={u.isActive ? '' : 'bg-slate-50/60'}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar user={u} size="sm" className={u.isActive ? '' : 'opacity-50'} />
                          <div className="min-w-0">
                            <p className="flex items-center gap-2 truncate font-medium text-slate-900">
                              {fullName(u)}
                              {isSelf && <span className="rounded bg-slate-100 px-1.5 text-xs font-normal text-slate-600">Tú</span>}
                            </p>
                            <p className="truncate text-xs text-slate-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <Badge color={ROLE_COLORS[u.role.name]}>{ROLE_LABELS[u.role.name]}</Badge>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">{activityText(u)}</td>
                      <td className="px-5 py-3">{u.isActive ? <Badge color="green">Activo</Badge> : <Badge color="slate">Desactivado</Badge>}</td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600" title={u.lastLoginAt ? formatDate(u.lastLoginAt) : undefined}>
                        {u.lastLoginAt ? timeAgo(u.lastLoginAt) : <span className="text-slate-400">Nunca</span>}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end">
                          <RowButton icon={Pencil} label={`Editar a ${fullName(u)}`} onClick={() => setModal({ user: u })} />
                          <RowButton
                            icon={u.isActive ? UserX : UserCheck}
                            label={isSelf ? 'No puedes desactivar tu cuenta' : u.isActive ? `Desactivar a ${fullName(u)}` : `Reactivar a ${fullName(u)}`}
                            disabled={isSelf || run.isPending}
                            onClick={() => toggleStatus(u)}
                          />
                          <RowButton
                            icon={Trash2}
                            label={isSelf ? 'No puedes eliminar tu cuenta' : `Eliminar a ${fullName(u)}`}
                            danger
                            disabled={isSelf || run.isPending}
                            onClick={() => remove(u)}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <Pagination meta={data?.meta} onPageChange={(p) => setParam('page', String(p))} />

      <UserFormModal
        key={modal?.user?.id ?? (modal ? 'new' : 'closed')}
        open={Boolean(modal)}
        onClose={() => setModal(null)}
        user={modal?.user}
        isSelf={modal?.user?.id === me.id}
        onSaved={async (saved) => {
          // Si el admin se edita a sí mismo, refresca su nombre en la barra lateral
          if (saved.id === me.id) setUser((prev) => ({ ...prev, ...saved }));
          await invalidate();
        }}
      />
    </>
  );
}
