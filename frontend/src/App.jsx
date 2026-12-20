import { lazy } from 'react';
import { Route, Routes } from 'react-router';
import useAuth from './hooks/useAuth';
import ProtectedRoute from './routes/ProtectedRoute';
import GuestRoute from './routes/GuestRoute';
import AuthLayout from './layouts/AuthLayout';
import AppLayout from './layouts/AppLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import ProfilePage from './pages/ProfilePage';
import { ForbiddenPage, NotFoundPage, OfflinePage } from './pages/StatusPages';
import { FullPageSpinner } from './components/ui/Spinner';

// Páginas de cursos cargadas bajo demanda (Markdown, editor...): el bundle inicial es más ligero
const CatalogPage = lazy(() => import('./pages/courses/CatalogPage'));
const MyCoursesPage = lazy(() => import('./pages/courses/MyCoursesPage'));
const CourseDetailPage = lazy(() => import('./pages/courses/CourseDetailPage'));
const LessonPage = lazy(() => import('./pages/courses/LessonPage'));
const CourseEditorPage = lazy(() => import('./pages/manage/CourseEditorPage'));
const ActivityPage = lazy(() => import('./pages/activities/ActivityPage'));
const MyGradesPage = lazy(() => import('./pages/courses/MyGradesPage'));
const ActivityManagePage = lazy(() => import('./pages/manage/ActivityManagePage'));
const CourseAnnouncementsPage = lazy(() => import('./pages/courses/CourseAnnouncementsPage'));
const CourseForumsPage = lazy(() => import('./pages/forums/CourseForumsPage'));
const ForumPage = lazy(() => import('./pages/forums/ForumPage'));
const ThreadPage = lazy(() => import('./pages/forums/ThreadPage'));
const UsersPage = lazy(() => import('./pages/admin/UsersPage'));
const CategoriesPage = lazy(() => import('./pages/admin/CategoriesPage'));

export default function App() {
  const { status } = useAuth();

  // Mientras se valida el token guardado no se decide ninguna ruta (evita parpadeos)
  if (status === 'loading') return <FullPageSpinner />;
  if (status === 'offline') return <OfflinePage />;

  return (
    <Routes>
      {/* Públicas (solo sin sesión) */}
      <Route element={<GuestRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Privadas (cualquier rol) */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/catalog" element={<CatalogPage />} />
          <Route path="/my-courses" element={<MyCoursesPage />} />
          <Route path="/courses/:slug" element={<CourseDetailPage />} />
          <Route path="/learn/:courseId/:lessonId" element={<LessonPage />} />
          <Route path="/courses/:slug/grades" element={<MyGradesPage />} />
          <Route path="/activities/:id" element={<ActivityPage />} />
          <Route path="/courses/:slug/announcements" element={<CourseAnnouncementsPage />} />
          <Route path="/courses/:slug/forums" element={<CourseForumsPage />} />
          <Route path="/forums/:id" element={<ForumPage />} />
          <Route path="/threads/:id" element={<ThreadPage />} />
        </Route>
      </Route>

      {/* Gestión de cursos: solo docentes y administradores */}
      <Route element={<ProtectedRoute roles={['teacher', 'admin']} />}>
        <Route element={<AppLayout />}>
          <Route path="/manage/courses/new" element={<CourseEditorPage />} />
          <Route path="/manage/courses/:id" element={<CourseEditorPage />} />
          <Route path="/manage/activities/:id" element={<ActivityManagePage />} />
        </Route>
      </Route>

      {/* Administración: solo administradores */}
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route element={<AppLayout />}>
          <Route path="/admin/users" element={<UsersPage />} />
          <Route path="/admin/categories" element={<CategoriesPage />} />
        </Route>
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
