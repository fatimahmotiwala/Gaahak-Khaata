// One form for BOTH a credit (customer took goods, owes more) and a payment (customer paid).
// Only the heading and the reason label change. It lives inside a BottomSheet.
//   <EntryForm type="credit" customerId={id} knownReasons={[...]} onSaved={() => ...} />
// knownReasons: reasons already written on this customer's credits (offered as buttons too).

import { useEffect, useState } from 'react';
import { api } from '../api';
import { useAuth } from '../hooks/useAuth';
import { useLanguage } from '../hooks/useLanguage';
import { suggestedReasons } from '../utils/reasons';
import { todayISO } from '../utils/format';
import Field from './Field';

// Starter words, shown only until the shop has its own reasons (see utils/reasons.js)
const STARTER_REASONS = ['reasonRation', 'reasonDawa', 'reasonDoodh', 'reasonKapray'];

export default function EntryForm({ type, customerId, knownReasons = [], onSaved }) {
  const { t } = useLanguage();
  const { shop } = useAuth();
  const isCredit = type === 'credit';

  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // This shop's most used reasons come from the server (the same list on every phone)
  const [serverReasons, setServerReasons] = useState([]);
  useEffect(() => {
    if (!isCredit) return undefined;
    let ignore = false;
    api('/entries/reasons')
      .then((data) => {
        if (!ignore) setServerReasons(data.reasons || []);
      })
      .catch(() => {}); // the buttons are only a help; the form works without them
    return () => {
      ignore = true;
    };
  }, [isCredit, shop?.id]);

  const reasons = isCredit
    ? suggestedReasons(serverReasons, knownReasons, STARTER_REASONS.map((key) => t(key)))
    : [];

  // Only digits and one dot can be typed, so "abc" never gets in
  function handleAmount(e) {
    const cleaned = e.target.value.replace(/[^\d.]/g, '');
    if ((cleaned.match(/\./g) || []).length > 1) return;
    setAmount(cleaned);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Amount: more than 0, at most 2 decimals (paisa)
    if (!/^\d+(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) return setError(t('errAmount'));
    if (!date) return setError(t('errDate'));
    // A reason is needed for a credit; for a payment the note is optional
    if (isCredit && !note.trim()) return setError(t('errReason'));

    setError('');
    setSaving(true);
    try {
      await api(`/customers/${customerId}/entries`, {
        method: 'POST',
        body: { type, amount: Number(amount), date, note: note.trim() },
      });
      onSaved();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field
        label={`${t('amount')} (Rs)`}
        type="text"
        inputMode="decimal" // opens the number keypad
        dir="ltr"
        placeholder="500"
        maxLength={12}
        value={amount}
        onChange={handleAmount}
        autoComplete="off"
        autoFocus
      />
      <Field label={t('date')} type="date" dir="ltr" max={todayISO()} value={date} onChange={(e) => setDate(e.target.value)} />
      <Field
        label={isCredit ? t('reasonLabel') : t('noteOptional')}
        value={note}
        maxLength={100}
        onChange={(e) => setNote(e.target.value)}
        autoComplete="off"
      />

      {reasons.length > 0 && (
        <div className="quick-reasons">
          {reasons.map((reason) => (
            <button key={reason} type="button" className="chip" onClick={() => setNote(reason)}>
              {reason}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-primary btn-big" disabled={saving}>
        {saving ? t('pleaseWait') : t('save')}
      </button>
    </form>
  );
}
