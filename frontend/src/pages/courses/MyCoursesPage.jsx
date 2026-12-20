import { useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Plus } from 'lucide-react';
import { coursesApi } from '../../api/courses';
import useAuth from '../../hooks/useAuth';
import { courseLink } from '../../lib/navigation';
import PageHeader from '../../components/PageHeader';
import CourseCard from '../../components/CourseCard';
import Button from '../../components/ui/Button';
import Tabs from '../../components/ui/Tabs';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';

// Filtros por rol: el estudiante filtra por su inscripción; docente/admin por estado del curso
const FILTERS = {
  student: [
    { id: 'all', label: 'Todos', match: () => true },
    { id: 'active', label: 'En curso', match: (c) => c.enrollment.status === 'active' },
    { id: 'completed', label: 'Completados', match: (c) => c.enrollment.status === 'completed' },
  ],
  staff: [
    { id: 'all', label: 'Todos', match: () => true },
    { id: 'published', label: 'Publicados', match: (c) => c.status === 'published' },
    { id: 'draft', label: 'Borradores', match: (c) => c.status === 'draft' },
    { id: 'archived', label: 'Archivados', match: (c) => c.status === 'archived' },
  ],
};

export default function MyCoursesPage() {
  const { role } = useAuth();
  const isStudent = role === 'student';
  const filters = FILTERS[isStudent ? 'student' : 'staff'];
  const [filter, setFilter] = useState('all');

  const { data: courses, isPending, error, refetch } = useQuery({ queryKey: ['courses', 'mine'], queryFn: coursesApi.mine });
  const visible = courses?.filter(filters.find((f) => f.id === filter).match) ?? [];

  return (
    <>
      <PageHeader
        title={role === 'admin' ? 'Todos los cursos' : 'Mis cursos'}
        description={isStudent ? 'Los cursos en los que estás inscrito.' : 'Crea y gestiona el contenido de tus cursos.'}
        actions={
          !isStudent && (
            <Link to="/manage/courses/new">
              <Button icon={Plus}>Nuevo curso</Button>
            </Link>
          )
        }
      />

      <Tabs
        tabs={filters.map((f) => ({ id: f.id, label: `${f.label}${courses ? ` (${courses.filter(f.match).length})` : ''}` }))}
        active={filter}
        onChange={setFilter}
      />

      {isPending && <Spinner />}
      {error && <QueryError error={error} onRetry={refetch} />}
      {courses && visible.length === 0 && (
        <EmptyState
          icon={BookOpen}
          title="No hay cursos aquí"
          description={isStudent ? 'Inscríbete en un curso desde el catálogo.' : 'Crea un curso nuevo para empezar.'}
          action={
            <Link to={isStudent ? '/catalog' : '/manage/courses/new'}>
              <Button>{isStudent ? 'Ver catálogo' : 'Crear curso'}</Button>
            </Link>
          }
        />
      )}
      {visible.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((course) => (
            <CourseCard key={course.id} course={course} to={courseLink(course, role)} showStatus={!isStudent} />
          ))}
        </div>
      )}
    </>
  );
}
