// Guard #2 + the shared frame for logged-in screens.
// Needs a shop to be chosen. If none is open yet -> "choose your shop" screen.
// Otherwise: top bar + the screen + bottom navigation.

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import TopBar from './TopBar';
import BottomNav from './BottomNav';

export default function ProtectedLayout() {
  const { shop } = useAuth();

  if (!shop) return <Navigate to="/choose-shop" replace />;

  return (
    <div className="app-shell">
      <TopBar />
      <main className="page">
        <Outlet />
      </main>
      <BottomNav />
    </div>
  );
}
