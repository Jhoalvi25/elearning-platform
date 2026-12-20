import { Link, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, ClipboardList, ExternalLink, Info, Layers, Table2, Users } from 'lucide-react';
import { useCourse } from '../../hooks/useCourseQueries';
import { COURSE_STATUS } from '../../lib/format';
import PageHeader from '../../components/PageHeader';
import Tabs from '../../components/ui/Tabs';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import QueryError from '../../components/ui/QueryError';
import Alert from '../../components/ui/Alert';
import CourseInfoForm from './CourseInfoForm';
import CourseContentManager from './CourseContentManager';
import CourseStudents from './CourseStudents';
import CourseActivitiesManager from './CourseActivitiesManager';
import GradebookTab from './GradebookTab';

const TABS = [
  { id: 'info', label: 'Información', icon: Info },
  { id: 'content', label: 'Contenido', icon: Layers },
  { id: 'activities', label: 'Actividades', icon: ClipboardList },
  { id: 'grades', label: 'Calificaciones', icon: Table2 },
  { id: 'students', label: 'Estudiantes', icon: Users },
];

function BackLink() {
  return (
    <Link to="/my-courses" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-700">
      <ArrowLeft className="size-4" /> Mis cursos
    </Link>
  );
}

// /manage/courses/new y /manage/courses/:id?tab=info|content|students
export default function CourseEditorPage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === searchParams.get('tab')) ? searchParams.get('tab') : 'info';
  const { data: course, isPending, error, refetch } = useCourse(id);

  if (!id) {
    return (
      <div className="mx-auto max-w-3xl">
        <BackLink />
        <PageHeader title="Nuevo curso" description="Empieza con los datos básicos; después podrás añadir unidades, clases y materiales." />
        <CourseInfoForm />
      </div>
    );
  }

  if (isPending) return <Spinner className="py-24" />;
  if (error) return <QueryError error={error} onRetry={refetch} />;
  if (!course.access?.canManage) {
    return <Alert type="error">No tienes permiso para editar este curso.</Alert>;
  }

  const status = COURSE_STATUS[course.status];
  return (
    <div className="mx-auto max-w-5xl">
      <BackLink />
      <PageHeader
        title={course.title}
        description={
          <span className="flex items-center gap-2">
            <Badge color={status?.color}>{status?.label}</Badge>
            <span>{course.studentsCount ?? 0} estudiante(s)</span>
          </span>
        }
        actions={
          <Link
            to={`/courses/${course.slug}`}
            className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm ring-1 ring-slate-300 hover:bg-slate-50"
          >
            <ExternalLink className="size-4" /> {course.status === 'published' ? 'Ver en el catálogo' : 'Vista previa del curso'}
          </Link>
        }
      />
      <Tabs
        tabs={TABS}
        active={tab}
        onChange={(next) => {
          setSearchParams({ tab: next }, { replace: true });
          refetch(); // la cabecera (estado, nº de estudiantes) puede haber cambiado en otra sesión
        }}
      />
      {/* key: si el curso cambia (otro id), el formulario se reinicia con sus datos */}
      {tab === 'info' && <CourseInfoForm key={course.id} course={course} />}
      {tab === 'content' && <CourseContentManager course={course} />}
      {tab === 'activities' && <CourseActivitiesManager course={course} />}
      {tab === 'grades' && <GradebookTab course={course} />}
      {tab === 'students' && <CourseStudents course={course} />}
    </div>
  );
}
