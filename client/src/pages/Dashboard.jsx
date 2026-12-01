// Placeholder: the real Dashboard screen replaces this later.
import ComingSoon from '../components/ComingSoon';
import { useLanguage } from '../hooks/useLanguage';

export default function Dashboard() {
  const { t } = useLanguage();
  return <ComingSoon title={t('dashboard')} />;
}
