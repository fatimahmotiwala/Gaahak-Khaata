// The bar at the top of every logged-in screen:
// shop name (tap to switch shop), language button, log out.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { LANGUAGES } from '../i18n';
import BottomSheet from './BottomSheet';
import LanguageOptions from './LanguageOptions';

export default function TopBar() {
  const { shop, logout } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const [langOpen, setLangOpen] = useState(false);

  const current = LANGUAGES.find((l) => l.code === lang);

  return (
    <>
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
          {/* Shows the current language; tapping opens the three choices */}
          <button
            type="button"
            className="chip"
            onClick={() => setLangOpen(true)}
            aria-label={t('language')}
          >
            {current.short}
          </button>
          <button type="button" className="chip" onClick={logout}>
            {t('logout')}
          </button>
        </div>
      </header>

      {/* Outside the <header> on purpose, so the pop-up covers the bottom bar too */}
      <BottomSheet open={langOpen} title={t('language')} onClose={() => setLangOpen(false)}>
        <LanguageOptions layout="stack" onPick={() => setLangOpen(false)} />
      </BottomSheet>
    </>
  );
}
