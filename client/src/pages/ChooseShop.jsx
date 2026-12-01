// "Choose your shop" screen.
// One phone number can own several shops. Tap one to open its ledger,
// or add another shop. Also reached by tapping the shop name in the top bar.

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { formatPhone } from '../utils/format';
import { MAX_SHOP_NAME_LENGTH, validateShopName } from '../utils/validation';
import AuthPage from '../components/AuthPage';
import BottomSheet from '../components/BottomSheet';
import Field from '../components/Field';
import { Empty } from '../components/States';

export default function ChooseShop() {
  const { phone, shops, shop, selectShop, addShop, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [busyId, setBusyId] = useState(null); // which shop is being opened
  const [error, setError] = useState('');

  // The "add another shop" pop-up
  const [sheetOpen, setSheetOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');

  // Tap a shop -> open it
  async function openShop(id) {
    setError('');
    setBusyId(id);
    try {
      await selectShop(id);
      navigate('/');
    } catch (err) {
      setError(err.message);
      setBusyId(null);
    }
  }

  // Save a new shop, then open it straight away
  async function handleAdd(e) {
    e.preventDefault();
    const problem = validateShopName(newName);
    if (problem) {
      setAddError(t(problem));
      return;
    }
    setAddError('');
    setAdding(true);
    try {
      const created = await addShop(newName.trim());
      await selectShop(created.id);
      navigate('/');
    } catch (err) {
      setAddError(err.message);
      setAdding(false);
    }
  }

  return (
    // If a shop is already open, the arrow at the top of the card goes back to it
    <AuthPage title={t('chooseShop')} backTo={shop ? '/' : undefined}>
      <p className="muted">{formatPhone(phone)}</p>

      {shops.length === 0 && <Empty text={t('noShops')} />}

      {/* One big button per shop */}
      {shops.map((s) => (
        <button
          key={s.id}
          type="button"
          className="shop-option"
          disabled={busyId !== null}
          onClick={() => openShop(s.id)}
        >
          <span className="shop-option-name">{s.name}</span>
          <span className="muted">
            {busyId === s.id ? (
              '...'
            ) : shop && shop.id === s.id ? (
              t('current')
            ) : (
              <span className="chevron">›</span> // flips automatically for right-to-left Urdu
            )}
          </span>
        </button>
      ))}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <button type="button" className="btn btn-ghost" onClick={() => setSheetOpen(true)}>
        + {t('addShop')}
      </button>

      <p className="center">
        <button type="button" className="link-button" onClick={logout}>
          {t('logout')}
        </button>
      </p>

      <BottomSheet open={sheetOpen} title={t('addShop')} onClose={() => setSheetOpen(false)}>
        <form onSubmit={handleAdd} noValidate>
          <Field
            label={t('shopName')}
            maxLength={MAX_SHOP_NAME_LENGTH}
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          {addError && (
            <p className="error" role="alert">
              {addError}
            </p>
          )}
          <button type="submit" className="btn btn-primary btn-big" disabled={adding}>
            {adding ? t('pleaseWait') : t('save')}
          </button>
        </form>
      </BottomSheet>
    </AuthPage>
  );
}
