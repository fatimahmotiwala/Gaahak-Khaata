import { useContext } from 'react';
import { LanguageContext } from '../context/language-context';

// Use inside any screen:  const { t } = useLanguage();  ...  <h1>{t('customers')}</h1>
export function useLanguage() {
  return useContext(LanguageContext);
}
