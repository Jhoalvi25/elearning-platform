import useAuth from '../../hooks/useAuth';
import AdminDashboard from './AdminDashboard';
import TeacherDashboard from './TeacherDashboard';
import StudentDashboard from './StudentDashboard';

const BY_ROLE = { admin: AdminDashboard, teacher: TeacherDashboard, student: StudentDashboard };

// La misma ruta "/" muestra un panel distinto según el rol
export default function DashboardPage() {
  const { role } = useAuth();
  const Dashboard = BY_ROLE[role];
  return <Dashboard />;
}
