import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { Search, UserMinus, Users } from 'lucide-react';
import { toast } from 'sonner';
import { coursesApi } from '../../api/courses';
import { courseKeys, useInvalidateCourse } from '../../hooks/useCourseQueries';
import useDebounce from '../../hooks/useDebounce';
import useConfirm from '../../hooks/useConfirm';
import { formatDate, fullName } from '../../lib/format';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Avatar from '../../components/ui/Avatar';
import Badge from '../../components/ui/Badge';
import ProgressBar from '../../components/ui/ProgressBar';
import Pagination from '../../components/ui/Pagination';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';

const ENROLLMENT_STATUS = {
  active: { label: 'En curso', color: 'indigo' },
  completed: { label: 'Completado', color: 'green' },
  dropped: { label: 'Baja', color: 'slate' },
};

export default function CourseStudents({ course }) {
  const confirm = useConfirm();
  const invalidate = useInvalidateCourse();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search.trim(), 300);
  const params = { search: debounced || undefined, page, limit: 20 };

  const students = useQuery({
    queryKey: courseKeys.students(course.id, params),
    queryFn: () => coursesApi.students(course.id, params),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: (userId) => coursesApi.removeStudent(course.id, userId),
    onSuccess: async () => {
      await invalidate();
      toast.success('Estudiante dado de baja');
    },
    onError: (err) => toast.error(err.message),
  });

  const onRemove = async (student) => {
    const ok = await confirm({
      title: `¿Dar de baja a ${fullName(student)}?`,
      description: 'Perderá el acceso al curso. Su progreso se conserva si vuelve a inscribirse.',
      confirmText: 'Dar de baja',
      danger: true,
    });
    if (ok) remove.mutate(student.id);
  };

  const rows = students.data?.data ?? [];
  const meta = students.data?.meta;

  return (
    <Card
      padded={false}
      title="Estudiantes inscritos"
      description={meta ? `${meta.total} estudiante(s)` : undefined}
      action={
        <div className="relative w-56">
          <Search className="pointer-events-none absolute left-3 top-1/2 z-10 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Buscar…"
            aria-label="Buscar estudiantes"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pl-9"
          />
        </div>
      }
    >
      {students.isPending ? (
        <Spinner className="py-12" />
      ) : students.isError ? (
        <div className="p-5">
          <QueryError error={students.error} onRetry={students.refetch} />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Users}
          title={debounced ? 'Sin resultados' : 'Aún no hay estudiantes'}
          description={debounced ? 'Prueba con otro nombre o correo.' : course.status === 'published' ? 'Los estudiantes pueden inscribirse desde el catálogo.' : 'Publica el curso para que los estudiantes puedan inscribirse.'}
        />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Estudiante</th>
                  <th className="px-5 py-3 font-medium">Inscripción</th>
                  <th className="px-5 py-3 font-medium">Estado</th>
                  <th className="w-48 px-5 py-3 font-medium">Progreso</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className={`divide-y divide-slate-100 ${students.isPlaceholderData ? 'opacity-60' : ''}`}>
                {rows.map((enrollment) => {
                  const s = enrollment.student;
                  const status = ENROLLMENT_STATUS[enrollment.status] ?? ENROLLMENT_STATUS.active;
                  return (
                    <tr key={enrollment.id}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar user={s} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900">{fullName(s)}</p>
                            <p className="truncate text-xs text-slate-500">{s.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3 text-slate-600">{formatDate(enrollment.enrolledAt)}</td>
                      <td className="px-5 py-3">
                        <Badge color={status.color}>{status.label}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <ProgressBar value={Number(enrollment.progress)} label="" />
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          title="Dar de baja"
                          onClick={() => onRemove(s)}
                          disabled={remove.isPending && remove.variables === s.id}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <UserMinus className="size-4" />
                          <span className="sr-only">Dar de baja a {fullName(s)}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {meta?.totalPages > 1 && (
            <div className="border-t border-slate-100 px-5 py-3">
              <Pagination meta={meta} onPageChange={setPage} />
            </div>
          )}
        </>
      )}
    </Card>
  );
}
