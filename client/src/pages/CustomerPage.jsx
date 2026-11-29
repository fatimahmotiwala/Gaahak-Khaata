// Placeholder: the real CustomerPage screen replaces this later.
import ComingSoon from '../components/ComingSoon';
import { useLanguage } from '../hooks/useLanguage';

export default function CustomerPage() {
  const { t } = useLanguage();
  return <ComingSoon title={t('customers')} />;
}
