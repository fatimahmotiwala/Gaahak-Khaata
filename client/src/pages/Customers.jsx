// Placeholder: the real Customers screen replaces this later.
import ComingSoon from '../components/ComingSoon';
import { useLanguage } from '../hooks/useLanguage';

export default function Customers() {
  const { t } = useLanguage();
  return <ComingSoon title={t('customers')} />;
}
