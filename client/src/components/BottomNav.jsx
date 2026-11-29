// The navigation bar at the bottom (easy to reach with a thumb).

import { NavLink } from 'react-router-dom';
import { useLanguage } from '../hooks/useLanguage';

export default function BottomNav() {
  const { t } = useLanguage();

  return (
    <nav className="bottom-nav" aria-label="Main">
      {/* "end" makes the Dashboard link active ONLY on "/" and not on every page */}
      <NavLink to="/" end className="nav-item">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 20V10m6 10V4m6 16v-7m4 7H2" />
        </svg>
        <span>{t('dashboard')}</span>
      </NavLink>

      <NavLink to="/customers" className="nav-item">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="9" cy="8" r="3.2" />
          <path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5" />
          <path d="M16 5.2a3 3 0 0 1 0 5.6M18 14.8c1.9.7 3 2.4 3 5.2" />
        </svg>
        <span>{t('customers')}</span>
      </NavLink>
    </nav>
  );
}
