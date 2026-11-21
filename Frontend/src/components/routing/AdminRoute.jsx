import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import PageLoader from '../ui/PageLoader';

// Only admins pass. The real protection is on the server; this just hides pages from other users.
export default function AdminRoute() {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  if (!isAdmin) return <Navigate to="/access-denied" replace />;
  return <Outlet />;
}
