// The frame shared by Login, Signup and Choose-shop.
// BEHIND: a night street with pieces of the shop around it (awning, sign, lanterns, counter).
// IN FRONT: a white card with the form and the language buttons.
// On a phone the street fills the whole screen with the shop in pieces around the card.
// On a laptop it is one wide street: the whole shop on the left and the card beside it
// (see "Login / Signup" in index.css).

import { useLanguage } from '../hooks/useLanguage';
import LanguageOptions from './LanguageOptions';
import HeroBackdrop from './HeroBackdrop';
import ShopIllustration from './ShopIllustration';
import ShopFront from './ShopFront';

export default function AuthPage({ title, children }) {
  const { lang, t } = useLanguage();

  return (
    <div className="auth-screen">
      {/* The background picture. It stays still while the card scrolls over it. */}
      <div className="auth-scene" aria-hidden="true">
        <HeroBackdrop />
        {/* The app name is written on the hanging sign, in the chosen language */}
        <ShopIllustration name={t('appName')} small={lang === 'ur'} />
        {/* Laptop only: the whole shop standing in the street beside the card */}
        <ShopFront name={t('appName')} small={lang === 'ur'} />
      </div>

      <main className="auth-panel">
        <h1 className="sr-only">{t('appName')}</h1>
        <div className="auth-body">
          <div className="card">
            <h2 className="auth-title">{title}</h2>
            {children}
            <div className="auth-lang">
              <LanguageOptions />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
