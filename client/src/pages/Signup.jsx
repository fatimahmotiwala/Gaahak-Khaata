// Signup screen: shop name + phone number + password.
// This creates the person's account AND their first shop in one go.

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { validateSignup } from '../utils/validation';
import AuthPage from '../components/AuthPage';
import Field from '../components/Field';
import PasswordField from '../components/PasswordField';

export default function Signup() {
  const { shop, register, selectShop } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [shopName, setShopName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Already inside a shop? Go to the dashboard.
  if (shop) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();

    // Check the form first
    const problem = validateSignup({ shopName, phone, password });
    if (problem) {
      setError(t(problem));
      return;
    }

    setError('');
    setBusy(true);
    try {
      const shops = await register({ shopName: shopName.trim(), phone, password });
      await selectShop(shops[0].id); // open the shop we just created
      navigate('/');
    } catch (err) {
      setError(err.message); // e.g. "This phone number is already registered"
      setBusy(false);
    }
  }

  return (
    <AuthPage title={t('signup')}>
      <form onSubmit={handleSubmit} noValidate>
        <Field
          label={t('shopName')}
          autoComplete="organization"
          value={shopName}
          onChange={(e) => setShopName(e.target.value)}
        />
        <Field
          label={t('phone')}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          dir="ltr" // numbers are always written left to right
          placeholder="0300-1234567"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <PasswordField
          label={t('password')}
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="btn btn-primary btn-big" disabled={busy}>
          {busy ? t('pleaseWait') : t('signup')}
        </button>
      </form>

      <p className="center">
        {t('haveAccount')} <Link to="/login">{t('login')}</Link>
      </p>
    </AuthPage>
  );
}
