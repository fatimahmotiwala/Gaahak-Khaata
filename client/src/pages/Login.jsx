// Login screen: phone number + password.
// After login the person may own several shops:
//   - exactly one shop  -> open it straight away
//   - none or several   -> go to the "choose your shop" screen

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { PHONE_MAX_LENGTH, typePhone } from '../utils/format';
import { validateLogin } from '../utils/validation';
import AuthPage from '../components/AuthPage';
import Field from '../components/Field';
import PasswordField from '../components/PasswordField';

export default function Login() {
  const { shop, login, selectShop } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  // What the person has typed so far
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(''); // red message under the form
  const [busy, setBusy] = useState(false); // true while waiting for the server

  // Already inside a shop? No need to log in again.
  if (shop) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser reloading the page

    // 1. Check the form first, so we do not bother the server with bad input
    const problem = validateLogin({ phone, password });
    if (problem) {
      setError(t(problem));
      return;
    }

    // 2. Ask the server
    setError('');
    setBusy(true);
    try {
      const shops = await login({ phone, password });
      if (shops.length === 1) {
        await selectShop(shops[0].id); // only one shop: open it
        navigate('/');
      } else {
        navigate('/choose-shop'); // several (or none): let them choose
      }
    } catch (err) {
      setError(err.message); // e.g. "Wrong phone number or password"
      setBusy(false); // let them try again
    }
  }

  return (
    <AuthPage title={t('login')}>
      <form onSubmit={handleSubmit} noValidate>
        <Field
          label={t('phone')}
          type="tel"
          inputMode="tel" // opens the phone keypad
          autoComplete="tel"
          dir="ltr" // numbers are always written left to right
          placeholder="0300-1234567"
          maxLength={PHONE_MAX_LENGTH}
          value={phone}
          onChange={(e) => setPhone(typePhone(e.target.value))}
        />
        <PasswordField
          label={t('password')}
          autoComplete="current-password"
          inputMode="numeric"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}

        {/* Disabled while waiting, so it cannot be pressed twice */}
        <button type="submit" className="btn btn-primary btn-big" disabled={busy}>
          {busy ? t('pleaseWait') : t('login')}
        </button>
      </form>

      <p className="center">
        {t('noAccount')} <Link to="/signup">{t('signup')}</Link>
      </p>
    </AuthPage>
  );
}
