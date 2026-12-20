import { Link, useNavigate, useParams } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { BookOpen, CalendarDays, Clock, LogOut, Pencil, PlayCircle, Users } from 'lucide-react';
import { toast } from 'sonner';
import { coursesApi } from '../../api/courses';
import useAuth from '../../hooks/useAuth';
import useConfirm from '../../hooks/useConfirm';
import { useCourse, useCourseUnits, useInvalidateCourse } from '../../hooks/useCourseQueries';
import { COURSE_STATUS, flattenLessons, formatDay, formatDuration, fullName } from '../../lib/format';
import Markdown from '../../components/Markdown';
import Syllabus from '../../components/Syllabus';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Avatar from '../../components/ui/Avatar';
import Button from '../../components/ui/Button';
import ProgressBar from '../../components/ui/ProgressBar';
import Spinner from '../../components/ui/Spinner';
import QueryError from '../../components/ui/QueryError';
import Alert from '../../components/ui/Alert';
import CourseActivities from '../../components/activities/CourseActivities';
import { CourseNav } from '../../components/course/CourseHeader';

export default function CourseDetailPage() {
  const { slug } = useParams();
  const { role } = useAuth();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const invalidate = useInvalidateCourse();

  const { data: course, isPending, error, refetch } = useCourse(slug);
  const access = course?.access;
  const canView = access?.isEnrolled || access?.canManage;
  // El temario con "completed" por clase solo existe para quien tiene acceso
  const units = useCourseUnits(course?.id, Boolean(canView));

  const enroll = useMutation({
    mutationFn: () => coursesApi.enroll(course.id),
    onSuccess: async () => {
      await invalidate();
      toast.success('¡Te has inscrito! Ya puedes empezar.');
    },
    onError: (err) => toast.error(err.message),
  });

  const unenroll = useMutation({
    mutationFn: () => coursesApi.unenroll(course.id),
    onSuccess: async () => {
      await invalidate();
      toast.success('Has abandonado el curso');
    },
    onError: (err) => toast.error(err.message),
  });

  if (isPending) return <Spinner />;
  if (error) return <QueryError error={error} onRetry={refetch} />;

  const syllabus = units.data ?? course.units;
  const lessons = flattenLessons(syllabus);
  const totalMinutes = lessons.reduce((sum, l) => sum + (l.durationMinutes || 0), 0);
  const nextLesson = lessons.find((l) => !l.completed) ?? lessons[0];
  const lessonHref = (lesson) => `/learn/${course.id}/${lesson.id}`;
  const status = COURSE_STATUS[course.status];
  const ended = course.endDate && course.endDate < new Date().toISOString().slice(0, 10);

  const onUnenroll = async () => {
    const ok = await confirm({
      title: '¿Abandonar el curso?',
      description: 'Dejarás de ver su contenido. Si vuelves a inscribirte más adelante, conservarás tu progreso.',
      confirmText: 'Abandonar',
      danger: true,
    });
    if (ok) unenroll.mutate();
  };

  return (
    <>
      {canView && (
        <div className="mb-6">
          <CourseNav course={course} />
        </div>
      )}
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-6">
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              {course.category && <Badge color="indigo">{course.category.name}</Badge>}
              {course.status !== 'published' && <Badge color={status.color}>{status.label}</Badge>}
            </div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{course.title}</h1>
            <div className="mt-4 flex items-center gap-3">
              <Avatar user={course.teacher} size="sm" />
              <p className="text-sm text-slate-600">
                Impartido por <span className="font-medium text-slate-900">{fullName(course.teacher)}</span>
              </p>
            </div>
            <dl className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              <div className="flex items-center gap-1.5">
                <BookOpen className="size-4" /> {lessons.length} clase(s)
              </div>
              {totalMinutes > 0 && (
                <div className="flex items-center gap-1.5">
                  <Clock className="size-4" /> {formatDuration(totalMinutes)}
                </div>
              )}
              <div className="flex items-center gap-1.5">
                <Users className="size-4" /> {course.studentsCount} estudiante(s)
              </div>
              {(course.startDate || course.endDate) && (
                <div className="flex items-center gap-1.5">
                  <CalendarDays className="size-4" /> {formatDay(course.startDate)} – {formatDay(course.endDate)}
                </div>
              )}
            </dl>
          </div>

          {course.description && (
            <Card title="Descripción">
              <Markdown>{course.description}</Markdown>
            </Card>
          )}

          <Card title="Temario" description={canView ? undefined : 'Inscríbete para acceder a las clases.'}>
            <Syllabus units={syllabus} lessonHref={canView ? lessonHref : undefined} />
          </Card>

          {access.isEnrolled && <CourseActivities course={course} />}
        </div>

        {/* Panel de acción */}
        <aside className="lg:sticky lg:top-8 lg:self-start">
          <div className="overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-slate-200">
            <div className="aspect-video bg-gradient-to-br from-indigo-500 to-violet-500">
              {course.thumbnailUrl ? (
                <img src={course.thumbnailUrl} alt="" className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center">
                  <BookOpen className="size-12 text-white/70" />
                </div>
              )}
            </div>
            <div className="space-y-4 p-5">
              {access.canManage && (
                <>
                  <Alert type="info">Eres el docente de este curso{role === 'admin' ? ' (o administrador)' : ''}.</Alert>
                  <Button icon={Pencil} className="w-full" onClick={() => navigate(`/manage/courses/${course.id}`)}>
                    Editar curso
                  </Button>
                  {lessons.length > 0 && (
                    <Link to={lessonHref(lessons[0])} className="block">
                      <Button variant="secondary" icon={PlayCircle} className="w-full">
                        Vista previa de las clases
                      </Button>
                    </Link>
                  )}
                </>
              )}

              {access.isEnrolled && (
                <>
                  <ProgressBar value={access.enrollment.progress} label="Tu progreso" />
                  {access.enrollment.status === 'completed' && <Alert type="success">¡Has completado este curso!</Alert>}
                  {nextLesson && (
                    <Link to={lessonHref(nextLesson)} className="block">
                      <Button icon={PlayCircle} size="lg" className="w-full">
                        {access.enrollment.progress > 0 ? 'Continuar' : 'Empezar'}
                      </Button>
                    </Link>
                  )}
                  <Button variant="ghost" icon={LogOut} className="w-full" loading={unenroll.isPending} onClick={onUnenroll}>
                    Abandonar curso
                  </Button>
                </>
              )}

              {!access.canManage && !access.isEnrolled && role === 'student' && (
                <>
                  {course.status !== 'published' || ended ? (
                    <Alert type="info">Este curso no admite inscripciones.</Alert>
                  ) : (
                    <Button size="lg" className="w-full" loading={enroll.isPending} onClick={() => enroll.mutate()}>
                      Inscribirme gratis
                    </Button>
                  )}
                </>
              )}

              {!access.canManage && role !== 'student' && (
                <p className="text-sm text-slate-500">Solo los estudiantes pueden inscribirse en los cursos.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
