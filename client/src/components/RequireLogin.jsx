// Guard #1: you must be logged in (a phone number) to see these screens.
// Not logged in -> sent to the login screen.

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loading } from './States';

export default function RequireLogin() {
  const { status, phone } = useAuth();

  if (status === 'loading') return <Loading />; // still checking the saved token
  if (!phone) return <Navigate to="/login" replace />;

  return <Outlet />; // show the screen inside
}
