// The Dashboard: how much is owed in total, who owes the most, and who takes credit most often.
// The server does the adding up (see docs/DASHBOARD_API.md); this screen only shows the numbers.

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { useLanguage } from '../hooks/useLanguage';
import { formatMoney, todayISO } from '../utils/format';
import { fill } from '../utils/text';
import Field from '../components/Field';
import { Empty, ErrorMessage, Loading } from '../components/States';

export default function Dashboard() {
  const { t } = useLanguage();

  // ---- The summary (total, counts, top debtors) ----
  const [summary, setSummary] = useState(null); // null = not loaded yet
  const [summaryError, setSummaryError] = useState('');
  const [summaryKey, setSummaryKey] = useState(0); // change it to ask again

  useEffect(() => {
    let ignore = false;
    async function load() {
      try {
        const data = await api('/dashboard');
        if (!ignore) {
          setSummary(data);
          setSummaryError('');
        }
      } catch (err) {
        if (!ignore) setSummaryError(err.message);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [summaryKey]);

  return (
    <div className="page">
      <h1 className="sr-only">{t('dashboard')}</h1>

      {summaryError && !summary && <ErrorMessage message={summaryError} onRetry={() => setSummaryKey((k) => k + 1)} />}
      {!summaryError && !summary && <Loading />}

      {summary && (
        <>
          <Hero summary={summary} />
          <div className="dash-cols">
            <TopDebtors debtors={summary.topDebtors} />
            <Frequency />
          </div>
        </>
      )}
    </div>
  );
}

// The big card: total outstanding and "4 of 12 customers owe money"
function Hero({ summary }) {
  const { t } = useLanguage();
  const total = Number(summary.totalOutstanding) || 0;

  return (
    <div className="balance-card dash-hero" aria-live="polite">
      <span className="balance-label">{t('dashTotal')}</span>
      <span className={`balance-amount ${total > 0 ? 'owe' : 'clear'}`} dir="ltr">
        {formatMoney(total)}
      </span>
      <span className="dash-line">
        {total > 0
          ? fill(t('dashCount'), { owing: summary.owingCount, total: summary.customerCount })
          : t('dashNobody')}
      </span>
    </div>
  );
}

// The five customers who owe most. A thin bar behind each row shows the size compared with the biggest.
function TopDebtors({ debtors }) {
  const { t } = useLanguage();
  const biggest = Math.max(...debtors.map((d) => Number(d.balance) || 0), 1);

  return (
    <section>
      <h2 className="section-title">{t('dashTop')}</h2>
      {debtors.length === 0 ? (
        <Empty text={t('dashNobody')} />
      ) : (
        <ul className="entry-list rank-list">
          {debtors.map((d) => (
            <li key={d.id}>
              <Link to={`/customers/${d.id}`} className="rank-row">
                <span className="rank-bar" style={{ width: `${((Number(d.balance) || 0) / biggest) * 100}%` }} />
                <span className="rank-name">{d.name}</span>
                <span className="rank-amount owe" dir="ltr">
                  {formatMoney(d.balance)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Who took credit most often, between two optional dates. Reloads when either date changes.
function Frequency() {
  const { t } = useLanguage();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const requestKey = `${from}|${to}`;
  const [result, setResult] = useState({ key: null, customers: null, error: '' });

  useEffect(() => {
    let ignore = false; // a newer choice of dates replaced this request

    async function load() {
      try {
        const params = new URLSearchParams();
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        const query = params.toString();
        const data = await api(`/dashboard/frequency${query ? `?${query}` : ''}`);
        if (!ignore) setResult({ key: requestKey, customers: data.customers, error: '' });
      } catch (err) {
        if (!ignore) setResult((old) => ({ key: requestKey, customers: old.customers, error: err.message }));
      }
    }
    load();

    return () => {
      ignore = true;
    };
  }, [from, to, requestKey]);

  const loading = result.key !== requestKey;
  const error = result.key === requestKey ? result.error : '';
  const customers = result.customers;

  return (
    <section>
      <h2 className="section-title">{t('dashFreq')}</h2>

      <div className="date-range">
        <Field label={t('dashFrom')} type="date" dir="ltr" max={to || todayISO()} value={from} onChange={(e) => setFrom(e.target.value)} />
        <Field label={t('dashTo')} type="date" dir="ltr" min={from || undefined} max={todayISO()} value={to} onChange={(e) => setTo(e.target.value)} />
      </div>
      {(from || to) && (
        <button
          type="button"
          className="link-button date-clear"
          onClick={() => {
            setFrom('');
            setTo('');
          }}
        >
          {t('dashClearDates')}
        </button>
      )}

      {error && !customers && <ErrorMessage message={error} onRetry={() => setFrom((f) => f)} />}
      {!error && customers === null && <Loading />}
      {error && customers && <p className="error" role="alert">{error}</p>}

      {customers &&
        (customers.length === 0 ? (
          <Empty text={t('dashNoCredit')} />
        ) : (
          // While new dates load, the old rows stay (slightly faded) so nothing jumps
          <ul className={`entry-list rank-list${loading ? ' is-loading' : ''}`} aria-busy={loading}>
            {customers.map((c) => (
              <li key={c.id}>
                <Link to={`/customers/${c.id}`} className="rank-row">
                  <span className="rank-name">{c.name}</span>
                  <span className="rank-right">
                    <span className="rank-count">{fill(t(c.count === 1 ? 'dashTime' : 'dashTimes'), { n: c.count })}</span>
                    <span className="rank-total muted" dir="ltr">
                      {formatMoney(c.total)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </section>
  );
}
