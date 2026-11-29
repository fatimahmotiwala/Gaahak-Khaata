// Placeholder: the real Login screen replaces this later.
import ComingSoon from '../components/ComingSoon';
import { useLanguage } from '../hooks/useLanguage';

export default function Login() {
  const { t } = useLanguage();
  return (
    <main className="page">
      <ComingSoon title={t('login')} />
    </main>
  );
}
