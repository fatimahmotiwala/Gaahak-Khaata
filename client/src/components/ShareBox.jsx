// The share box on the customer page.
// The shopkeeper makes a link; the customer opens it and sees a read-only statement (no login).
// The server keeps the random token on the customer. The link is built here from this page's own
// address, so it works on a laptop and on the live site without changes.

import { useRef, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { formatMoney, whatsappLink } from '../utils/format';
import { fill } from '../utils/text';

// customer: { id, name, phone, shareToken }   balance: number (what they owe; 0 or less = nothing owed)
// onChanged: runs after the link is made, replaced or turned off, so the page reloads
export default function ShareBox({ customer, balance, onChanged }) {
  const { t } = useLanguage();
  const { shop } = useAuth();
  const inputRef = useRef(null);

  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'new' | 'off' | null (asks "are you sure?")
  const [message, setMessage] = useState(''); // "Copied" or a hint
  const [error, setError] = useState('');

  const token = customer.shareToken || null;
  const link = token ? `${window.location.origin}/statement/${token}` : '';

  // Make or replace the link (POST), or turn it off (DELETE)
  async function send(method) {
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await api(`/customers/${customer.id}/share`, { method });
      setConfirm(null);
      onChanged();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  // Copy needs https or localhost. If it fails, select the link so it can be copied by hand.
  async function copy() {
    setError('');
    try {
      await navigator.clipboard.writeText(link);
      setMessage(t('shareCopied'));
    } catch {
      inputRef.current?.select();
      setMessage(t('shareCopyManual'));
    }
  }

  // A polite message with the balance and the link
  const owed = balance > 0;
  const text = fill(t(owed ? 'shareMessageOwe' : 'shareMessageClear'), {
    name: customer.name,
    shop: shop?.name || '',
    amount: formatMoney(balance),
    link,
  });

  return (
    <section className="share-box">
      <h2 className="section-title">{t('shareTitle')}</h2>

      {!token ? (
        <>
          <p className="muted">{t('shareHint')}</p>
          <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => send('POST')}>
            {busy ? t('pleaseWait') : t('shareCreate')}
          </button>
        </>
      ) : (
        <>
          <input
            ref={inputRef}
            className="share-link"
            dir="ltr"
            readOnly
            value={link}
            aria-label={t('shareTitle')}
            onFocus={(e) => e.target.select()}
          />
          <div className="action-row">
            <button type="button" className="btn btn-ghost" onClick={copy}>
              {t('shareCopy')}
            </button>
            <a className="btn btn-gold" href={whatsappLink(customer.phone, text)} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          </div>
          {message && (
            <p className="muted center" role="status">
              {message}
            </p>
          )}

          {/* Replacing or switching off cannot be undone, so ask first */}
          {confirm ? (
            <div className="share-confirm" role="alert">
              <p>{t(confirm === 'new' ? 'shareConfirmNew' : 'shareConfirmOff')}</p>
              <div className="action-row">
                <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => setConfirm(null)}>
                  {t('cancel')}
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={busy}
                  onClick={() => send(confirm === 'new' ? 'POST' : 'DELETE')}
                >
                  {busy ? t('pleaseWait') : t('shareYes')}
                </button>
              </div>
            </div>
          ) : (
            <div className="page-links">
              <button type="button" className="link-button" onClick={() => setConfirm('new')}>
                {t('shareNew')}
              </button>
              <button type="button" className="link-button" onClick={() => setConfirm('off')}>
                {t('shareOff')}
              </button>
            </div>
          )}
        </>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
