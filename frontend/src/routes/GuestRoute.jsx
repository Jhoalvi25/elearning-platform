import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../hooks/useAuth';

// Login y registro: si ya hay sesión, vuelve a donde quería ir el usuario (o al inicio)
export default function GuestRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (isAuthenticated) return <Navigate to={location.state?.from?.pathname || '/'} replace />;
  return <Outlet />;
}
