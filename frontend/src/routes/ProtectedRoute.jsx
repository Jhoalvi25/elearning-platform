import { Navigate, Outlet, useLocation } from 'react-router';
import useAuth from '../hooks/useAuth';

/**
 * Protege rutas: exige sesión y, opcionalmente, uno de los roles indicados.
 *   <Route element={<ProtectedRoute roles={['admin']} />}> ... </Route>
 */
export default function ProtectedRoute({ roles }) {
  const { isAuthenticated, role } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;
  if (roles && !roles.includes(role)) return <Navigate to="/403" replace />;
  return <Outlet />;
}
