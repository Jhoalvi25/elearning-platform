import { Link } from 'react-router';
import { useQueries, useQuery } from '@tanstack/react-query';
import { BookOpen, FilePen, GraduationCap, Presentation, ShieldCheck } from 'lucide-react';
import { usersApi } from '../../api/users';
import { coursesApi } from '../../api/courses';
import useAuth from '../../hooks/useAuth';
import { ROLE_LABELS, formatDate, fullName, greeting } from '../../lib/format';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import QueryError from '../../components/ui/QueryError';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';

const ROLE_COLORS = { admin: 'red', teacher: 'indigo', student: 'green' };

// Pide solo 1 registro: nos interesa meta.total
const totalOf = (resource, fetcher, params) => ({
  queryKey: ['stats', resource, params],
  queryFn: () => fetcher({ ...params, limit: 1 }).then((r) => r.meta.total),
});

export default function AdminDashboard() {
  const { user } = useAuth();

  const [students, teachers, admins, published, drafts] = useQueries({
    queries: [
      totalOf('users', usersApi.list, { role: 'student' }),
      totalOf('users', usersApi.list, { role: 'teacher' }),
      totalOf('users', usersApi.list, { role: 'admin' }),
      totalOf('courses', coursesApi.list, { status: 'published' }),
      totalOf('courses', coursesApi.list, { status: 'draft' }),
    ],
  });

  const recent = useQuery({
    queryKey: ['users', 'recent'],
    queryFn: () => usersApi.list({ limit: 6 }).then((r) => r.data),
  });

  const stats = [
    { icon: GraduationCap, label: 'Estudiantes', q: students, to: '/admin/users?role=student' },
    { icon: Presentation, label: 'Docentes', q: teachers, to: '/admin/users?role=teacher' },
    { icon: ShieldCheck, label: 'Administradores', q: admins, to: '/admin/users?role=admin' },
    { icon: BookOpen, label: 'Cursos publicados', q: published, to: '/my-courses' },
    { icon: FilePen, label: 'Cursos en borrador', q: drafts, to: '/my-courses' },
  ];

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.firstName}`} description="Estado general de la plataforma." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map(({ icon, label, q, to }) => (
          <Link key={label} to={to} className="rounded-xl transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-indigo-600">
            <StatCard icon={icon} label={label} value={q.error ? '—' : q.data} loading={q.isPending} />
          </Link>
        ))}
      </div>

      <Card
        title="Últimos usuarios registrados"
        className="mt-8"
        padded={false}
        action={
          <Link to="/admin/users" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">
            Ver todos
          </Link>
        }
      >
        {recent.isPending && <Spinner />}
        {recent.error && (
          <div className="p-5">
            <QueryError error={recent.error} onRetry={recent.refetch} />
          </div>
        )}
        {recent.data && (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-100 text-sm">
              <thead className="bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Usuario</th>
                  <th className="px-5 py-3">Rol</th>
                  <th className="px-5 py-3">Estado</th>
                  <th className="px-5 py-3">Alta</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.data.map((u) => (
                  <tr key={u.id}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar user={u} size="sm" />
                        <div>
                          <p className="font-medium text-slate-900">{fullName(u)}</p>
                          <p className="text-slate-500">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <Badge color={ROLE_COLORS[u.role.name]}>{ROLE_LABELS[u.role.name]}</Badge>
                    </td>
                    <td className="px-5 py-3">
                      {u.isActive ? <Badge color="green">Activo</Badge> : <Badge>Desactivado</Badge>}
                    </td>
                    <td className="px-5 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
