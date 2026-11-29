// The bar at the top of every logged-in screen:
// shop name (tap to switch shop), language button, log out.

import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';

export default function TopBar() {
  const { shop, logout } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const navigate = useNavigate();

  return (
    <header className="topbar">
      {/* Tapping the shop name goes to the "choose your shop" screen */}
      <button
        type="button"
        className="shop-switch"
        onClick={() => navigate('/choose-shop')}
        aria-label={t('switchShop')}
      >
        <span className="shop-name">{shop.name}</span>
        <span aria-hidden="true">▾</span>
      </button>

      <div className="topbar-actions">
        <button type="button" className="chip" onClick={toggleLang}>
          {lang === 'en' ? 'Urdu' : 'English'}
        </button>
        <button type="button" className="chip" onClick={logout}>
          {t('logout')}
        </button>
      </div>
    </header>
  );
}
