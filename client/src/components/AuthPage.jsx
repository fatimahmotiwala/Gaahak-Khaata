// The frame shared by Login, Signup and Choose-shop:
// a drawing of a shop on a night street on top, a white card with the form that
// overlaps it, and the language buttons underneath.

import { useLanguage } from '../hooks/useLanguage';
import LanguageOptions from './LanguageOptions';
import HeroBackdrop from './HeroBackdrop';
import ShopIllustration from './ShopIllustration';

export default function AuthPage({ title, children }) {
  const { lang, t } = useLanguage();

  return (
    <div className="auth-screen">
      <header className="auth-hero">
        {/* The street at night behind, then the shop in front of it.
            The app name is written on the shop sign, in the chosen language. */}
        <HeroBackdrop />
        <ShopIllustration name={t('appName')} small={lang === 'ur'} />
        <h1 className="sr-only">{t('appName')}</h1>
      </header>

      <main className="auth-body">
        <div className="card">
          <h2 className="auth-title">{title}</h2>
          {children}
        </div>

        <LanguageOptions />
      </main>
    </div>
  );
}
