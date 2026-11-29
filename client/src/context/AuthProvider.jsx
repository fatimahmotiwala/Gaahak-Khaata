// Keeps track of who is logged in.
//
// Login is by PHONE NUMBER, and one phone can own several shops:
//   1. register / login  -> we know the person (phone) and their list of shops
//   2. selectShop        -> they pick which shop's ledger to open
// The server gives us a token after step 1, and a new token tied to the
// chosen shop after step 2. We always save the latest one.
//
// state.status : 'loading' while we check a saved token, then 'ready'
// state.phone  : the logged-in phone number (null = logged out)
// state.shops  : all shops this phone owns  [{ id, name }]
// state.shop   : the shop currently open (null = none chosen yet)

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './auth-context';
import { api, clearToken, getToken, setToken, setUnauthorizedHandler } from '../api';
import { normalizePhone } from '../utils/format';

const LOGGED_OUT = { status: 'ready', phone: null, shops: [], shop: null };

export default function AuthProvider({ children }) {
  // If there is a saved token we must ask the server who it belongs to first
  const [state, setState] = useState(
    getToken() ? { ...LOGGED_OUT, status: 'loading' } : LOGGED_OUT
  );

  const clear = useCallback(() => {
    clearToken();
    setState(LOGGED_OUT);
  }, []);

  // On page load: if a token is saved, restore the session ("who am I?")
  useEffect(() => {
    setUnauthorizedHandler(clear); // server rejected our token -> log out
    if (!getToken()) return;
    api('/auth/me')
      .then((me) =>
        setState({ status: 'ready', phone: me.phone, shops: me.shops || [], shop: me.shop || null })
      )
      .catch(clear);
  }, [clear]);

  // Saves the token and the list of shops after register / login.
  // Returns the shops so the screen can decide where to go next.
  function startSession(data) {
    setToken(data.token);
    const shops = data.shops || [];
    setState({ status: 'ready', phone: data.phone, shops, shop: null });
    return shops;
  }

  async function register({ shopName, phone, password }) {
    const data = await api('/auth/register', {
      method: 'POST',
      body: { shopName, phone: normalizePhone(phone), password },
    });
    return startSession(data);
  }

  async function login({ phone, password }) {
    const data = await api('/auth/login', {
      method: 'POST',
      body: { phone: normalizePhone(phone), password },
    });
    return startSession(data);
  }

  // Open one of this phone's shops
  async function selectShop(shopId) {
    const data = await api('/auth/select-shop', { method: 'POST', body: { shopId } });
    setToken(data.token); // new token that knows which shop is open
    setState((s) => ({ ...s, shop: data.shop }));
    return data.shop;
  }

  // Create another shop under the same phone number
  async function addShop(name) {
    const data = await api('/shops', { method: 'POST', body: { name } });
    setState((s) => ({ ...s, shops: [...s.shops, data.shop] }));
    return data.shop;
  }

  const value = useMemo(
    () => ({ ...state, register, login, selectShop, addShop, logout: clear }),
    // register/login/etc. only use setState, so they are safe to leave out
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, clear]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
