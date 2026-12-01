// Temporary content for screens we have not built yet.
// Every route has one, so the app always starts and the layout can be tested.
// Each placeholder page gets replaced by the real screen later.

import { useLanguage } from '../hooks/useLanguage';

export default function ComingSoon({ title }) {
  const { t } = useLanguage();
  return (
    <div className="card">
      <h1>{title}</h1>
      <p className="muted">{t('comingSoon')}</p>
    </div>
  );
}
