// Remembers the chosen language ('en' or 'ur' = Roman Urdu)
// and gives screens a t() function to look up words.

import { useState } from 'react';
import { LanguageContext } from './language-context';
import { dictionaries } from '../i18n';
import { getItem, setItem } from '../utils/storage';

const LANG_KEY = 'gk_lang';

export default function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => (getItem(LANG_KEY) === 'ur' ? 'ur' : 'en'));

  function toggleLang() {
    const next = lang === 'en' ? 'ur' : 'en';
    setLang(next);
    setItem(LANG_KEY, next); // remembered after a refresh
  }

  // t('save') -> the word in the current language.
  // Falls back to English, then to the key itself, so nothing is ever blank.
  function t(key) {
    return dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  }

  return (
    <LanguageContext.Provider value={{ lang, toggleLang, t }}>{children}</LanguageContext.Provider>
  );
}
