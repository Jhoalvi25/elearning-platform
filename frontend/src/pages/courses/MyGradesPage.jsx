import { Link, useParams } from 'react-router';
import CourseHeader from '../../components/course/CourseHeader';
import { useQuery } from '@tanstack/react-query';
import { Award, ClipboardCheck, TrendingUp } from 'lucide-react';
import { gradesApi } from '../../api/activities';
import { activityKeys } from '../../hooks/useActivityQueries';
import { useCourse } from '../../hooks/useCourseQueries';
import { ACTIVITY_TYPES, formatNumber, formatScore, scoreColor } from '../../lib/activities';
import StatCard from '../../components/ui/StatCard';
import Card from '../../components/ui/Card';
import Alert from '../../components/ui/Alert';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import QueryError from '../../components/ui/QueryError';

const pct = (n) => (n === null || n === undefined ? '—' : `${formatNumber(n)}%`);

export default function MyGradesPage() {
  const { slug } = useParams();
  const course = useCourse(slug);
  const courseId = course.data?.id;
  const enrolled = Boolean(course.data?.access?.isEnrolled);

  const grades = useQuery({
    queryKey: activityKeys.myGrades(courseId),
    queryFn: () => gradesApi.mine(courseId),
    enabled: enrolled,
  });

  if (course.isPending) return <Spinner className="py-24" />;
  if (course.error) return <QueryError error={course.error} onRetry={course.refetch} />;
  if (!enrolled) return <Alert type="info">Inscríbete en el curso para ver tus calificaciones.</Alert>;
  if (grades.isPending) return <Spinner className="py-24" />;
  if (grades.error) return <QueryError error={grades.error} onRetry={grades.refetch} />;

  const g = grades.data;
  const byActivity = new Map(g.items.map((i) => [i.activityId, i]));
  const usesWeights = g.totalWeight > 0;

  return (
    <div className="mx-auto max-w-4xl">
      <CourseHeader course={course.data} />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard icon={Award} label="Nota final (sobre 100)" value={formatNumber(g.finalGrade)} hint="Lo no calificado cuenta como 0" />
        <StatCard icon={TrendingUp} label="Media actual" value={pct(g.currentAverage)} hint="Solo actividades calificadas" />
        <StatCard icon={ClipboardCheck} label="Calificadas" value={`${g.gradedCount} / ${g.activities.length}`} />
      </div>

      {usesWeights && g.totalWeight < 100 && (
        <div className="mt-6">
          <Alert type="info">Las actividades publicadas suman un peso de {formatNumber(g.totalWeight)}%; la nota final se calcula sobre ese total.</Alert>
        </div>
      )}

      <Card className="mt-6" padded={false} title="Detalle por actividad">
        {g.activities.length === 0 ? (
          <EmptyState icon={ClipboardCheck} title="Aún no hay actividades evaluables" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Actividad</th>
                  {usesWeights && <th className="px-5 py-3 text-right font-medium">Peso</th>}
                  <th className="px-5 py-3 text-right font-medium">Nota</th>
                  <th className="px-5 py-3 text-right font-medium">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {g.activities.map((a) => {
                  const item = byActivity.get(a.id);
                  return (
                    <tr key={a.id} className="align-top">
                      <td className="px-5 py-3">
                        <Link to={`/activities/${a.id}`} className="font-medium text-slate-900 hover:text-indigo-700">
                          {a.title}
                        </Link>
                        <p className="text-xs text-slate-500">{ACTIVITY_TYPES[a.type]?.label}</p>
                        {item?.feedback && <p className="mt-1 whitespace-pre-wrap text-xs italic text-slate-600">“{item.feedback}”</p>}
                      </td>
                      {usesWeights && <td className="px-5 py-3 text-right text-slate-600">{formatNumber(a.weight)}%</td>}
                      <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-slate-900">{formatScore(item?.score, a.maxScore)}</td>
                      <td className={`px-5 py-3 text-right font-semibold ${scoreColor(item?.percentage)}`}>{pct(item?.percentage)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
