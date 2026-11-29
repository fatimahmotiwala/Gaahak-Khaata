// The three language buttons: English, اردو, Roman Urdu.
// Each language is written in its own script so people can spot theirs.
//
//   <LanguageOptions />                       small row (login screens)
//   <LanguageOptions layout="stack" />        big buttons, one per line (pop-up)
//   onPick: runs after a choice, e.g. to close the pop-up

import { useLanguage } from '../hooks/useLanguage';
import { LANGUAGES } from '../i18n';

export default function LanguageOptions({ layout = 'row', onPick }) {
  const { lang, setLang } = useLanguage();

  return (
    <div className={`lang-options lang-${layout}`} role="group" aria-label="Language">
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          className={`lang-btn${lang === l.code ? ' active' : ''}`}
          aria-pressed={lang === l.code}
          lang={l.code === 'ur' ? 'ur' : 'en'} // so the Urdu label uses an Urdu font
          onClick={() => {
            setLang(l.code);
            if (onPick) onPick();
          }}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
