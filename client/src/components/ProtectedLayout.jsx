// Guard #2 + the shared frame for logged-in screens.
// Needs a shop to be chosen. If none is open yet -> "choose your shop" screen.
// Otherwise: the menu (top bar + navigation) and the screen.

import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import TopBar from './TopBar';
import BottomNav from './BottomNav';
import FlagString from './FlagString';

export default function ProtectedLayout() {
  const { shop } = useAuth();

  if (!shop) return <Navigate to="/choose-shop" replace />;

  return (
    <div className="app-shell">
      {/* One group for the top bar + navigation: a side menu on a laptop, top and bottom bars on a phone */}
      <div className="sidebar">
        <TopBar />
        <BottomNav />
      </div>
      {/* The flags hang over the top of every screen */}
      <div className="content-col">
        <FlagString />
        <main className="page">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
