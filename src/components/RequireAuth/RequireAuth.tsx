import { useLocation, Navigate, Outlet } from 'react-router-dom';
import { useAppSelector } from '../../store/hooks';
import Loader from '../Loaders/Suspense';

export function RequireAuth() {
  const location = useLocation();
  const { user, status } = useAppSelector((state) => state.userSlice);
  const hasToken = Boolean(localStorage.getItem('token'));

  if (!user && hasToken && (status === 'init' || status === 'loading')) {
    return <Loader />;
  }

  if (!user) {
    return <Navigate to={'/login'} state={{ from: location }} replace />;
  }

  return <Outlet />;
}
