// Remembers the chosen language and gives screens a t() function to look up words.
//   'en' = English, 'ur' = Urdu script (right to left), 'ru' = Roman Urdu

import { useEffect, useState } from 'react';
import { LanguageContext } from './language-context';
import { LANGUAGES, dictionaries } from '../i18n';
import { getItem, setItem } from '../utils/storage';

const LANG_KEY = 'gk_lang';
const URDU_FONT_ID = 'gk-urdu-font';

// Urdu is normally written in the Nastaliq style. That font is large, so we only
// download it when someone actually picks Urdu. If it cannot load (no internet),
// the phone's own Urdu/Arabic font is used instead (see --font-ur in index.css).
function loadUrduFont() {
  if (document.getElementById(URDU_FONT_ID)) return;
  const link = document.createElement('link');
  link.id = URDU_FONT_ID;
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu:wght@400;700&display=swap';
  document.head.appendChild(link);
}

export default function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    const saved = getItem(LANG_KEY);
    return LANGUAGES.some((l) => l.code === saved) ? saved : 'en';
  });

  // Whenever the language changes, tell the whole page about it:
  //  - lang: lets the browser pick the right font and spell-check
  //  - dir:  Urdu script reads right to left, so the layout must flip
  useEffect(() => {
    const html = document.documentElement;
    html.lang = lang === 'ru' ? 'ur-Latn' : lang;
    html.dir = lang === 'ur' ? 'rtl' : 'ltr';
    if (lang === 'ur') loadUrduFont();
  }, [lang]);

  function setLang(code) {
    setLangState(code);
    setItem(LANG_KEY, code); // remembered after a refresh
  }

  // t('save') -> the word in the current language.
  // Falls back to English, then to the key itself, so nothing is ever blank.
  function t(key) {
    return dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  }

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>
  );
}
