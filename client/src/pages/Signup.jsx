// Placeholder: the real Signup screen replaces this later.
import ComingSoon from '../components/ComingSoon';
import { useLanguage } from '../hooks/useLanguage';

export default function Signup() {
  const { t } = useLanguage();
  return (
    <main className="page">
      <ComingSoon title={t('signup')} />
    </main>
  );
}
