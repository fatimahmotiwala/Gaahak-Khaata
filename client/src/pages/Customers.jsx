// The Customers screen: a search box, an Add button, a tick box "only who owe",
// and one row per customer (name, phone, balance). Tapping a row opens that customer.
//
// Three things make the search feel good:
//   1. Live: the list updates as you type, no search button.
//   2. Polite: we wait until you pause typing for 300ms before asking the server (debounce).
//   3. Safe: if a slow OLD answer arrives after a newer one, we ignore it (the "ignore" flag below).

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLanguage } from '../hooks/useLanguage';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { formatMoney, formatPhone } from '../utils/format';
import BottomSheet from '../components/BottomSheet';
import CustomerForm from '../components/CustomerForm';
import { Empty, ErrorMessage, Loading } from '../components/States';

export default function Customers() {
  const { t } = useLanguage();

  const [search, setSearch] = useState('');
  const [owingOnly, setOwingOnly] = useState(false);
  const [showArchived, setShowArchived] = useState(false); // archived customers are hidden unless asked for
  const [sheetOpen, setSheetOpen] = useState(false);

  const [reloadKey, setReloadKey] = useState(0); // change it to ask the server again

  // Phones are saved without dashes or spaces (03001234567), so if what was typed looks like a
  // phone number ("0300-123 45"), clean it the same way. Names are left alone.
  const trimmed = search.trim();
  const cleaned = /^[\d\s-]+$/.test(trimmed) ? trimmed.replace(/[\s-]/g, '') : trimmed;

  // The server is asked about the search text only after the typing pauses
  const searchForServer = useDebouncedValue(cleaned, 300);

  // A name for "the question we are asking right now". When it changes, a new request starts.
  const requestKey = `${searchForServer}|${owingOnly}|${showArchived}|${reloadKey}`;

  // The latest answer we received, and which question it was an answer to
  const [result, setResult] = useState({ key: null, customers: null, error: '' });

  // Ask the server whenever the (paused) search text, the tick box, or reloadKey changes
  useEffect(() => {
    let ignore = false; // set to true when a newer question replaces this one

    async function load() {
      try {
        const params = new URLSearchParams();
        if (searchForServer) params.set('search', searchForServer);
        if (owingOnly) params.set('owing', 'true');
        if (showArchived) params.set('archived', 'true');
        const query = params.toString();
        const data = await api(`/customers${query ? `?${query}` : ''}`);
        if (!ignore) setResult({ key: requestKey, customers: data.customers, error: '' });
      } catch (err) {
        // keep the old list (if any) so the screen does not go blank
        if (!ignore) setResult((old) => ({ key: requestKey, customers: old.customers, error: err.message }));
      }
    }
    load();

    // This runs when the next question starts: any answer to THIS one is now old, so ignore it
    return () => {
      ignore = true;
    };
  }, [searchForServer, owingOnly, showArchived, reloadKey, requestKey]);

  const customers = result.customers; // null = nothing loaded yet
  const loading = result.key !== requestKey; // true while the newest question is unanswered
  const error = result.key === requestKey ? result.error : '';

  // After a customer is saved: close the form and refresh the list
  function handleSaved() {
    setSheetOpen(false);
    setReloadKey((k) => k + 1);
  }

  const filtering = searchForServer !== '' || owingOnly;

  // Total owed by the customers shown (only those who owe). Added in paisa so there are no rounding surprises.
  const totalOwed = customers
    ? customers.reduce((sum, c) => sum + (Number(c.balance) > 0 ? Math.round(Number(c.balance) * 100) : 0), 0) / 100
    : 0;

  return (
    <div className="page">
      <h1 className="sr-only">{t('customers')}</h1>

      {/* Search + Add */}
      <div className="toolbar">
        <input
          className="search-input"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={t('searchPlaceholder')}
          autoComplete="off"
        />
        <button type="button" className="btn btn-primary toolbar-add" onClick={() => setSheetOpen(true)}>
          + {t('add')}
        </button>
      </div>

      {/* Tick box: only customers who owe money */}
      <label className="check-row">
        <input type="checkbox" checked={owingOnly} onChange={(e) => setOwingOnly(e.target.checked)} />
        <span>{t('onlyOwing')}</span>
      </label>

      {/* Tick box: look at archived customers instead (they can be unarchived on their own page) */}
      <label className="check-row">
        <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
        <span>{t('showArchived')}</span>
      </label>

      {/* The list. Order of checks: error, first load, empty, then the rows. */}
      {error && !customers && <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />}
      {!error && customers === null && <Loading />}

      {customers && (
        <>
          {/* A failed refresh keeps the old list on screen and shows the problem above it */}
          {error && <ErrorMessage message={error} onRetry={() => setReloadKey((k) => k + 1)} />}

          {customers.length === 0 ? (
            <Empty text={filtering ? t('noMatches') : showArchived ? t('noArchived') : t('noCustomers')} />
          ) : (
            // While a newer search is loading, the old rows stay (slightly faded) so nothing jumps around
            <ul className={`customer-list${loading ? ' is-loading' : ''}`} aria-busy={loading}>
              {/* Column titles, like the printed top of a ledger page (laptop only) */}
              <li className="ledger-head" aria-hidden="true">
                <span>{t('customers')}</span>
                <span>{t('colStatus')}</span>
                <span>{t('colBalance')}</span>
              </li>
              {customers.map((c) => (
                <li key={c.id} className="ledger-line">
                  <CustomerRow customer={c} />
                </li>
              ))}
              {/* The total at the foot of the page, with a double line above it */}
              <li className="ledger-total">
                <span>{t('totalOwed')}</span>
                <span className="owe" dir="ltr">
                  {formatMoney(totalOwed)}
                </span>
              </li>
            </ul>
          )}
        </>
      )}

      <BottomSheet open={sheetOpen} title={t('addCustomer')} onClose={() => setSheetOpen(false)}>
        <CustomerForm onSaved={handleSaved} />
      </BottomSheet>
    </div>
  );
}

// One row: name and phone on one side, the balance and a word saying what it means on the other.
// We never rely on colour alone: the word (Owes / Paid in advance / All clear) says it too.
function CustomerRow({ customer }) {
  const { t } = useLanguage();
  const balance = Number(customer.balance) || 0;

  let tone = 'clear';
  let word = t('allClear');
  if (balance > 0) {
    tone = 'owe'; // red: they owe the shop
    word = t('owes');
  } else if (balance < 0) {
    word = t('advance'); // green: they paid more than they took
  }

  return (
    <Link to={`/customers/${customer.id}`} className="customer-row">
      <span className="customer-info">
        <span className="customer-name">{customer.name}</span>
        {customer.phone && (
          <span className="customer-phone" dir="ltr">
            {formatPhone(customer.phone)}
          </span>
        )}
      </span>
      <span className="customer-balance">
        <span className={`customer-amount ${tone}`} dir="ltr">
          {formatMoney(Math.abs(balance))}
        </span>
        <span className={`customer-word ${tone}`}>{word}</span>
      </span>
    </Link>
  );
}
