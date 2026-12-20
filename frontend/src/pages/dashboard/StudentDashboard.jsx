import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, GraduationCap, TrendingUp } from 'lucide-react';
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

export default function StudentDashboard() {
  const { user } = useAuth();
  const { data: courses, isPending, error, refetch } = useQuery({
    queryKey: ['courses', 'mine'],
    queryFn: coursesApi.mine,
  });

  const active = courses?.filter((c) => c.enrollment.status === 'active') ?? [];
  const completed = courses?.filter((c) => c.enrollment.status === 'completed') ?? [];
  const avgProgress = courses?.length
    ? Math.round(courses.reduce((sum, c) => sum + c.enrollment.progress, 0) / courses.length)
    : 0;

  return (
    <>
      <PageHeader title={`${greeting()}, ${user.firstName}`} description="Este es el resumen de tu aprendizaje." />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={BookOpen} label="Cursos en curso" value={active.length} loading={isPending} />
        <StatCard icon={CheckCircle2} label="Cursos completados" value={completed.length} loading={isPending} />
        <StatCard icon={TrendingUp} label="Progreso medio" value={`${avgProgress}%`} loading={isPending} />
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
                icon={GraduationCap}
                title="Aún no estás inscrito en ningún curso"
                description="Explora el catálogo y apúntate a tu primer curso."
                action={
                  <Link to="/catalog">
                    <Button>Ver catálogo</Button>
                  </Link>
                }
              />
            )}
            {courses?.length > 0 && (
              <div className="grid gap-4 p-5 sm:grid-cols-2">
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} to={`/courses/${course.slug}`} />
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
