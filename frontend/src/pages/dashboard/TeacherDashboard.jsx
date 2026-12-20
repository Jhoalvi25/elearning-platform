import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, FilePen, Presentation, Users } from 'lucide-react';
import { coursesApi } from '../../api/courses';
import useAuth from '../../hooks/useAuth';
import { greeting } from '../../lib/format';
import PageHeader from '../../components/PageHeader';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';
import CourseCard from '../../components/CourseCard';
import Button from '../../components/ui/Button';
import AnnouncementsFeed from '../../components/AnnouncementsFeed';
import PendingActivities from '../../components/activities/PendingActivities';

export default function TeacherDashboard() {
  const { user } = useAuth();
  const { data: courses, isPending, error, refetch } = useQuery({
    queryKey: ['courses', 'mine'],
    queryFn: coursesApi.mine,
  });

  const count = (status) => courses?.filter((c) => c.status === status).length ?? 0;
  const students = courses?.reduce((sum, c) => sum + (c.studentsCount ?? 0), 0) ?? 0;

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.firstName}`} description="Resumen de los cursos que impartes." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Presentation} label="Cursos" value={courses?.length ?? 0} loading={isPending} />
        <StatCard icon={BookOpen} label="Publicados" value={count('published')} loading={isPending} />
        <StatCard icon={FilePen} label="Borradores" value={count('draft')} loading={isPending} />
        <StatCard icon={Users} label="Estudiantes" value={students} hint="Suma de todos tus cursos" loading={isPending} />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title="Mis cursos" padded={false}>
            {isPending && <Spinner />}
            {error && (
              <div className="p-5">
                <QueryError error={error} onRetry={refetch} />
              </div>
            )}
            {courses?.length === 0 && (
              <EmptyState
                icon={Presentation}
                title="Todavía no tienes cursos"
                description="Crea tu primer curso y empieza a añadir contenido."
                action={
                  <Link to="/manage/courses/new">
                    <Button>Crear curso</Button>
                  </Link>
                }
              />
            )}
            {courses?.length > 0 && (
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} to={`/manage/courses/${course.id}`} showStatus />
                ))}
              </div>
            )}
          </Card>
        </div>
        <div className="space-y-8">
          <PendingActivities />
          <AnnouncementsFeed />
        </div>
      </div>
    </>
  );
}
