// One form used for BOTH adding a new customer and editing an existing one.
//   <CustomerForm onSaved={(customer) => ...} />                       -> add
//   <CustomerForm customer={customer} onSaved={(customer) => ...} />   -> edit
// When ADDING, you can also say how much the customer already owes (it is saved as a first credit),
// or tick "owes nothing". It lives inside a BottomSheet. The server decides what is allowed; we only check the basics first.

import { useState } from 'react';
import { api } from '../api';
import { useLanguage } from '../hooks/useLanguage';
import { MAX_CUSTOMER_NAME_LENGTH, MAX_CUSTOMER_NOTES_LENGTH } from '../utils/validation';
import { isValidPhone, normalizePhone, PHONE_MAX_LENGTH, todayISO, typePhone } from '../utils/format';
import Field from './Field';

export default function CustomerForm({ customer = null, onSaved }) {
  const { t } = useLanguage();

  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(typePhone(customer?.phone));
  const [notes, setNotes] = useState(customer?.notes || '');
  const [owesNothing, setOwesNothing] = useState(true); // ticked = no starting balance
  const [owed, setOwed] = useState('');
  const [createdId, setCreatedId] = useState(null); // set once the customer exists, so a retry never adds them twice
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Only digits and one dot can be typed in the amount box
  function handleOwed(e) {
    const cleaned = e.target.value.replace(/[^\d.]/g, '');
    if ((cleaned.match(/\./g) || []).length > 1) return;
    setOwed(cleaned);
  }

  async function handleSubmit(e) {
    e.preventDefault();

    // Name is required. Phone is optional, but if it is typed it must be a real number.
    if (!name.trim()) return setError(t('errCustomerName'));
    if (phone.trim() && !isValidPhone(phone)) return setError(t('errPhone'));
    // Adding: if "owes nothing" is not ticked, an amount is needed (more than 0, at most 2 decimals)
    const needsAmount = !customer && !owesNothing;
    if (needsAmount && (!/^\d+(\.\d{1,2})?$/.test(owed) || Number(owed) <= 0)) return setError(t('errAmount'));

    setError('');
    setSaving(true);
    try {
      const body = {
        name: name.trim(),
        phone: phone.trim() ? normalizePhone(phone) : '',
        notes: notes.trim(),
      };
      // Editing sends PATCH to the customer's address, adding sends POST to the list
      let data;
      if (customer) {
        data = await api(`/customers/${customer.id}`, { method: 'PATCH', body });
      } else {
        // Create the customer only once, even if saving the balance fails and she taps Save again
        let id = createdId;
        if (!id) {
          data = await api('/customers', { method: 'POST', body });
          id = data.customer.id;
          setCreatedId(id);
        }
        if (needsAmount) {
          await api(`/customers/${id}/entries`, {
            method: 'POST',
            body: { type: 'credit', amount: Number(owed), date: todayISO(), note: t('openingNote') },
          });
        }
        data = data || { customer: { id } };
      }
      onSaved(data.customer);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <Field
        label={t('customerName')}
        maxLength={MAX_CUSTOMER_NAME_LENGTH}
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoComplete="off"
        autoFocus
      />
      <Field
        label={t('phoneOptional')}
        type="tel"
        inputMode="tel"
        dir="ltr"
        placeholder="0300-1234567"
        maxLength={PHONE_MAX_LENGTH}
        value={phone}
        onChange={(e) => setPhone(typePhone(e.target.value))}
      />
      <Field
        label={t('notesOptional')}
        maxLength={MAX_CUSTOMER_NOTES_LENGTH}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        autoComplete="off"
      />

      {/* Starting balance: only when adding a new customer */}
      {!customer && (
        <>
          <Field
            label={`${t('owedAmount')} (Rs)`}
            type="text"
            inputMode="decimal"
            dir="ltr"
            placeholder="0"
            maxLength={12}
            value={owed}
            disabled={owesNothing}
            onChange={handleOwed}
            autoComplete="off"
          />
          <label className="check-row">
            <input
              type="checkbox"
              checked={owesNothing}
              onChange={(e) => {
                setOwesNothing(e.target.checked);
                if (e.target.checked) setOwed('');
              }}
            />
            <span>{t('owesNothing')}</span>
          </label>
        </>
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
