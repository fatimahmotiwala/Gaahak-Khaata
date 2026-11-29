// Placeholder: the real ChooseShop screen replaces this later.
import ComingSoon from '../components/ComingSoon';
import { useLanguage } from '../hooks/useLanguage';

export default function ChooseShop() {
  const { t } = useLanguage();
  return (
    <main className="page">
      <ComingSoon title={t('chooseShop')} />
    </main>
  );
}
