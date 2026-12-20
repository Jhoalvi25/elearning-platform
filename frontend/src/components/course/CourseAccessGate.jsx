import { Link } from 'react-router';
import { Lock } from 'lucide-react';
import { useCourse } from '../../hooks/useCourseQueries';
import Spinner from '../ui/Spinner';
import QueryError from '../ui/QueryError';
import EmptyState from '../ui/EmptyState';
import Button from '../ui/Button';

/**
 * Carga un curso (por id o slug) y solo muestra su contenido a inscritos y gestores.
 * children: (course) => JSX
 */
export default function CourseAccessGate({ idOrSlug, children }) {
  const { data: course, isPending, error, refetch } = useCourse(idOrSlug);
  if (isPending) return <Spinner className="py-24" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;
  if (!course.access?.isEnrolled && !course.access?.canManage) {
    return (
      <EmptyState
        icon={Lock}
        title="Contenido solo para inscritos"
        description="Inscríbete en el curso para ver sus anuncios y participar en los foros."
        action={
          <Link to={`/courses/${course.slug}`}>
            <Button>Ver el curso</Button>
          </Link>
        }
      />
    );
  }
  return children(course);
}
