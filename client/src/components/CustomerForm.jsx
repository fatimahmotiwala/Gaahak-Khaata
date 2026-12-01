// One form used for BOTH adding a new customer and editing an existing one.
//   <CustomerForm onSaved={(customer) => ...} />                       -> add
//   <CustomerForm customer={customer} onSaved={(customer) => ...} />   -> edit
// It lives inside a BottomSheet. The server decides what is allowed; we only check the basics first.

import { useState } from 'react';
import { api } from '../api';
import { useLanguage } from '../hooks/useLanguage';
import { isValidPhone, normalizePhone, PHONE_MAX_LENGTH } from '../utils/format';
import Field from './Field';

export default function CustomerForm({ customer = null, onSaved }) {
  const { t } = useLanguage();

  const [name, setName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [notes, setNotes] = useState(customer?.notes || '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();

    // Name is required. Phone is optional, but if it is typed it must be a real number.
    if (!name.trim()) return setError(t('errCustomerName'));
    if (phone.trim() && !isValidPhone(phone)) return setError(t('errPhone'));

    setError('');
    setSaving(true);
    try {
      const body = {
        name: name.trim(),
        phone: phone.trim() ? normalizePhone(phone) : '',
        notes: notes.trim(),
      };
      // Editing sends PATCH to the customer's address, adding sends POST to the list
      const data = customer
        ? await api(`/customers/${customer.id}`, { method: 'PATCH', body })
        : await api('/customers', { method: 'POST', body });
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
        onChange={(e) => setPhone(e.target.value)}
      />
      <Field
        label={t('notesOptional')}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        autoComplete="off"
      />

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
