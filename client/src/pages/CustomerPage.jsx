// One customer: the balance, buttons to add a credit or a payment, and the history.
// Entries are never deleted. A wrong entry is VOIDED (with a reason): it stays visible but is not counted.

import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import { useLanguage } from '../hooks/useLanguage';
import { formatDate, formatMoney, formatPhone, todayISO } from '../utils/format';
import { fill, showNote } from '../utils/text';
import BottomSheet from '../components/BottomSheet';
import CustomerForm from '../components/CustomerForm';
import EntryForm from '../components/EntryForm';
import ShareBox from '../components/ShareBox';
import Field from '../components/Field';
import { Empty, ErrorMessage, Loading } from '../components/States';

export default function CustomerPage() {
  const { id } = useParams();
  const { t } = useLanguage();

  const [reloadKey, setReloadKey] = useState(0); // change it to ask the server again
  const requestKey = `${id}|${reloadKey}`;
  const [result, setResult] = useState({ key: null, data: null, error: '' });

  // Which pop-up is open: 'credit' | 'payment' | 'edit' | null. voidTarget = the entry being voided.
  const [sheet, setSheet] = useState(null);
  const [voidTarget, setVoidTarget] = useState(null);
  const [archiveError, setArchiveError] = useState('');

  // Optional date filter for the history list ("YYYY-MM-DD" or ''). It only changes what is LISTED;
  // the balance card always uses every entry.
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  // Load the customer, their totals and their history
  useEffect(() => {
    let ignore = false; // a newer request replaced this one

    async function load() {
      try {
        const data = await api(`/customers/${id}`);
        if (!ignore) setResult({ key: requestKey, data, error: '' });
      } catch (err) {
        // keep the old data (if any) so the screen does not go blank
        if (!ignore) setResult((old) => ({ key: requestKey, data: old.data, error: err.message }));
      }
    }
    load();

    return () => {
      ignore = true;
    };
  }, [id, requestKey]);

  const data = result.data && result.data.customer.id === id ? result.data : null;
  const error = result.key === requestKey ? result.error : '';
  const reload = () => setReloadKey((k) => k + 1);

  // After a form is saved: close the pop-up and refresh
  function handleSaved() {
    setSheet(null);
    setVoidTarget(null);
    reload();
  }

  async function toggleArchive() {
    setArchiveError('');
    try {
      await api(`/customers/${id}`, { method: 'PATCH', body: { archived: !data.customer.archived } });
      reload();
    } catch (err) {
      setArchiveError(err.message);
    }
  }

  if (error && !data) {
    return (
      <div className="page">
        <BackBar title="" />
        <ErrorMessage message={error} onRetry={reload} />
      </div>
    );
  }
  if (!data) {
    return (
      <div className="page">
        <BackBar title="" />
        <Loading />
      </div>
    );
  }

  const { customer, totals, entries } = data;
  const balance = Number(totals.balance) || 0;

  let tone = 'clear';
  let word = t('allClear');
  if (balance > 0) {
    tone = 'owe';
    word = t('owes');
  } else if (balance < 0) {
    word = t('advance');
  }

  // The server sends oldest first (to work out the running balance); the shopkeeper wants newest first
  const history = [...entries].reverse();

  // Dates are "YYYY-MM-DD" text, so plain text comparison orders them correctly
  const shownHistory = history.filter((e) => {
    const day = String(e.date).slice(0, 10);
    return (!from || day >= from) && (!to || day <= to);
  });
  const filtering = Boolean(from || to);

  return (
    <div className="page">
      <BackBar title={customer.name} />

      {/* On a laptop these are two columns: details on the side, history beside them. On a phone they stack. */}
      <div className="customer-cols">
      <div className="customer-side">
      <div className="customer-details">
        {customer.phone && (
          <p dir="ltr" className="muted">
            {formatPhone(customer.phone)}
          </p>
        )}
        {customer.notes && <p className="muted">{customer.notes}</p>}
        {customer.archived && <p className="archived-tag">{t('archivedTag')}</p>}
      </div>

      {/* The big balance card */}
      <div className="balance-card" aria-live="polite">
        <span className={`balance-amount ${tone}`} dir="ltr">
          {formatMoney(Math.abs(balance))}
        </span>
        <span className={`balance-word ${tone}`}>{word}</span>
      </div>

      {error && <ErrorMessage message={error} onRetry={reload} />}

      {/* Two big buttons */}
      <div className="action-row">
        <button type="button" className="btn btn-primary btn-big" disabled={customer.archived} onClick={() => setSheet('credit')}>
          + {t('addCredit')}
        </button>
        <button type="button" className="btn btn-gold btn-big" disabled={customer.archived} onClick={() => setSheet('payment')}>
          + {t('addPayment')}
        </button>
      </div>

      {/* Link the customer can open to see their account (no login needed) */}
      <ShareBox customer={customer} balance={balance} onChanged={reload} />

      </div>

      <div className="customer-history">
      <h2 className="section-title">{t('history')}</h2>

      {history.length > 1 && (
        <div className="history-filter">
          <div className="date-range">
            <Field label={t('dashFrom')} type="date" dir="ltr" max={to || todayISO()} value={from} onChange={(e) => setFrom(e.target.value)} />
            <Field label={t('dashTo')} type="date" dir="ltr" min={from || undefined} max={todayISO()} value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          {filtering && (
            <p className="muted history-count">
              {fill(t('showingCount'), { shown: shownHistory.length, total: history.length })}{' '}
              <button type="button" className="link-button" onClick={() => { setFrom(''); setTo(''); }}>
                {t('dashClearDates')}
              </button>
            </p>
          )}
        </div>
      )}

      {history.length === 0 ? (
        <Empty text={t('noEntries')} />
      ) : shownHistory.length === 0 ? (
        <Empty text={t('noEntriesInRange')} />
      ) : (
        <ul className="entry-list">
          {shownHistory.map((entry) => (
            <li key={entry.id}>
              <EntryRow entry={entry} onVoid={() => setVoidTarget(entry)} />
            </li>
          ))}
        </ul>
      )}

      {/* Edit and archive. There is no delete anywhere. */}
      <div className="page-links">
        <button type="button" className="link-button" onClick={() => setSheet('edit')}>
          {t('editDetails')}
        </button>
        <button type="button" className="link-button" onClick={toggleArchive}>
          {customer.archived ? t('unarchive') : t('archive')}
        </button>
      </div>
      {archiveError && (
        <p className="error center" role="alert">
          {archiveError}
        </p>
      )}
      </div>
      </div>

      <BottomSheet open={sheet === 'credit'} title={t('addCredit')} onClose={() => setSheet(null)}>
        <EntryForm
          type="credit"
          customerId={id}
          knownReasons={entries.filter((e) => e.type === 'credit').map((e) => e.note)}
          onSaved={handleSaved}
        />
      </BottomSheet>
      <BottomSheet open={sheet === 'payment'} title={t('addPayment')} onClose={() => setSheet(null)}>
        <EntryForm type="payment" customerId={id} onSaved={handleSaved} />
      </BottomSheet>
      <BottomSheet open={sheet === 'edit'} title={t('editDetails')} onClose={() => setSheet(null)}>
        <CustomerForm customer={customer} onSaved={handleSaved} />
      </BottomSheet>
      <BottomSheet open={voidTarget !== null} title={t('voidTitle')} onClose={() => setVoidTarget(null)}>
        {voidTarget && <VoidForm entry={voidTarget} onDone={handleSaved} />}
      </BottomSheet>
    </div>
  );
}

// The arrow button + the customer's name at the top
function BackBar({ title }) {
  const { t } = useLanguage();
  return (
    <div className="page-head">
      <Link to="/customers" className="back-btn" aria-label={t('back')}>
        <svg className="back-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </Link>
      <h1 className="page-title">{title}</h1>
    </div>
  );
}

// One line of the history: date, reason, amount with + or -, and the balance after it.
// Credit = "+" (they owe more). Payment = "-" (they owe less). The sign says it, not only the colour.
function EntryRow({ entry, onVoid }) {
  const { t } = useLanguage();
  const isCredit = entry.type === 'credit';

  return (
    <div className={`entry${entry.voided ? ' entry-voided' : ''}`}>
      <div className="entry-top">
        <span className="entry-date" dir="ltr">{formatDate(entry.date)}</span>
        <span className={`entry-amount ${isCredit ? 'owe' : 'clear'}`} dir="ltr">
          {isCredit ? '+' : '-'} {formatMoney(entry.amount)}
        </span>
      </div>
      <div className="entry-mid">
        <span className="entry-note">{showNote(entry.note, t) || (isCredit ? t('credit') : t('payment'))}</span>
        {!entry.voided && (
          <span className="entry-balance muted" dir="ltr">
            {formatMoney(entry.runningBalance)}
          </span>
        )}
      </div>
      {entry.voided ? (
        <p className="void-reason">
          {t('voided')}: {entry.voidReason}
        </p>
      ) : (
        <button type="button" className="link-button entry-void" onClick={onVoid}>
          {t('voidAction')}
        </button>
      )}
    </div>
  );
}

// Asks WHY before voiding, then sends it
function VoidForm({ entry, onDone }) {
  const { t } = useLanguage();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!reason.trim()) return setError(t('errReason'));
    setError('');
    setSaving(true);
    try {
      await api(`/entries/${entry.id}/void`, { method: 'POST', body: { reason: reason.trim() } });
      onDone();
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <p className="muted" dir="ltr">
        {formatDate(entry.date)}: {entry.type === 'credit' ? '+' : '-'} {formatMoney(entry.amount)}
      </p>
      <Field label={t('voidReasonLabel')} value={reason} maxLength={100} onChange={(e) => setReason(e.target.value)} autoComplete="off" autoFocus />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-big" disabled={saving}>
        {saving ? t('pleaseWait') : t('voidConfirm')}
      </button>
    </form>
  );
}
