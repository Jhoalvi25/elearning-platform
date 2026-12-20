import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, ChevronLeft, ChevronRight, Circle, Clock, ListTree, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { lessonsApi } from '../../api/content';
import { courseKeys, useCourse, useCourseUnits, useInvalidateCourse } from '../../hooks/useCourseQueries';
import { formatDuration } from '../../lib/format';
import Syllabus from '../../components/Syllabus';
import Markdown from '../../components/Markdown';
import VideoEmbed from '../../components/VideoEmbed';
import MaterialsList from '../../components/MaterialsList';
import Button from '../../components/ui/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import QueryError from '../../components/ui/QueryError';
import Alert from '../../components/ui/Alert';
import Badge from '../../components/ui/Badge';

export default function LessonPage() {
  const { courseId, lessonId } = useParams();
  const [showSyllabus, setShowSyllabus] = useState(false); // móvil
  const invalidate = useInvalidateCourse();

  const course = useCourse(courseId);
  const units = useCourseUnits(courseId);
  const lesson = useQuery({ queryKey: courseKeys.lesson(lessonId), queryFn: () => lessonsApi.get(lessonId) });

  const isStudent = course.data?.access.isEnrolled;
  const canManage = course.data?.access.canManage;

  const toggle = useMutation({
    mutationFn: (completed) => (completed ? lessonsApi.complete(lessonId) : lessonsApi.uncomplete(lessonId)),
    onSuccess: async (result) => {
      await invalidate();
      if (result.completed && result.course.status === 'completed') toast.success('🎉 ¡Has completado el curso!');
      else if (result.completed) toast.success('Clase completada');
    },
    onError: (err) => toast.error(err.message),
  });

  const error = course.error || lesson.error;
  if (error) {
    return (
      <QueryError
        error={error}
        onRetry={() => {
          course.refetch();
          lesson.refetch();
        }}
      />
    );
  }
  if (course.isPending || lesson.isPending) return <Spinner />;

  const l = lesson.data;
  const progress = course.data.access.enrollment?.progress ?? 0;
  const lessonHref = (target) => `/learn/${courseId}/${target.id}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
      {/* Temario lateral */}
      <aside className="lg:sticky lg:top-8 lg:max-h-[calc(100vh-4rem)] lg:self-start lg:overflow-y-auto">
        <Link
          to={`/courses/${course.data.slug}`}
          className="mb-4 flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="size-4" /> {course.data.title}
        </Link>
        {isStudent && (
          <div className="mb-4">
            <ProgressBar value={progress} label="Progreso del curso" />
          </div>
        )}
        <button
          type="button"
          onClick={() => setShowSyllabus((v) => !v)}
          className="mb-3 flex w-full items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-slate-200 lg:hidden"
        >
          <ListTree className="size-4" /> {showSyllabus ? 'Ocultar temario' : 'Ver temario'}
        </button>
        <div className={`${showSyllabus ? 'block' : 'hidden'} lg:block`}>
          {units.data ? <Syllabus units={units.data} lessonHref={lessonHref} currentLessonId={lessonId} compact /> : <Spinner />}
        </div>
      </aside>

      {/* Clase */}
      <article className="min-w-0">
        {canManage && (
          <div className="mb-4">
            <Alert
              type="info"
              action={
                <Link to={`/manage/courses/${courseId}?tab=content`}>
                  <Button size="sm" variant="secondary" icon={Pencil}>
                    Editar
                  </Button>
                </Link>
              }
            >
              Vista previa del docente{!l.isPublished && ' · esta clase NO está publicada'}.
            </Alert>
          </div>
        )}

        <p className="text-sm font-medium text-indigo-600">{l.unit.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{l.title}</h1>
          {l.completed && <Badge color="green">Completada</Badge>}
        </div>
        {l.durationMinutes > 0 && (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <Clock className="size-4" /> {formatDuration(l.durationMinutes)}
          </p>
        )}

        <div className="mt-6 space-y-6">
          <VideoEmbed url={l.videoUrl} title={l.title} />
          {l.content ? (
            <div className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <Markdown>{l.content}</Markdown>
            </div>
          ) : (
            !l.videoUrl && <p className="text-sm text-slate-500">Esta clase no tiene contenido escrito.</p>
          )}

          {l.materials.length > 0 && (
            <section>
              <h2 className="mb-3 text-base font-semibold text-slate-900">Materiales de la clase</h2>
              <MaterialsList materials={l.materials} />
            </section>
          )}
        </div>

        {/* Pie: completar + navegación */}
        <div className="mt-8 flex flex-col gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          {isStudent ? (
            <Button
              variant={l.completed ? 'secondary' : 'primary'}
              icon={l.completed ? CheckCircle2 : Circle}
              loading={toggle.isPending}
              onClick={() => toggle.mutate(!l.completed)}
            >
              {l.completed ? 'Completada · desmarcar' : 'Marcar como completada'}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            {l.navigation.previousId && (
              <Link to={lessonHref({ id: l.navigation.previousId })}>
                <Button variant="secondary" icon={ChevronLeft}>
                  Anterior
                </Button>
              </Link>
            )}
            {l.navigation.nextId && (
              <Link to={lessonHref({ id: l.navigation.nextId })}>
                <Button>
                  Siguiente <ChevronRight className="size-4" />
                </Button>
              </Link>
            )}
          </div>
        </div>
      </article>
    </div>
  );
}
