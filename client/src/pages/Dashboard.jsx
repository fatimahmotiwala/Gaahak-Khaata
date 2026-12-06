// The Dashboard: how much is owed in total, who owes money (biggest or oldest first),
// and how much money was collected. The server does the adding up (see docs/DASHBOARD_API.md);
// this screen only shows the numbers.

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

  // ---- The summary (total, counts, everyone who owes) ----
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
            <Debtors debtors={summary.debtors} />
            <Collected />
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

// Everyone who owes money. Two ways to order them: largest amount, or oldest unpaid debt.
// A thin bar behind each row shows the size compared with the biggest.
function Debtors({ debtors }) {
  const { t } = useLanguage();
  const [sort, setSort] = useState('big'); // 'big' | 'old'

  const biggest = Math.max(...debtors.map((d) => Number(d.balance) || 0), 1);

  // The server sends them biggest first. For "oldest", the longest-unpaid comes first.
  const shown =
    sort === 'old'
      ? [...debtors].sort((a, b) => (b.oldestUnpaidDays ?? -1) - (a.oldestUnpaidDays ?? -1))
      : debtors;

  return (
    <section>
      <h2 className="section-title">{t('dashTop')}</h2>

      {debtors.length === 0 ? (
        <Empty text={t('dashNobody')} />
      ) : (
        <>
          <div className="sort-row" role="group" aria-label={t('dashTop')}>
            <button type="button" className={`chip${sort === 'big' ? ' chip-on' : ''}`} aria-pressed={sort === 'big'} onClick={() => setSort('big')}>
              {t('dashSortBig')}
            </button>
            <button type="button" className={`chip${sort === 'old' ? ' chip-on' : ''}`} aria-pressed={sort === 'old'} onClick={() => setSort('old')}>
              {t('dashSortOld')}
            </button>
          </div>

          <ul className="entry-list rank-list">
            {shown.map((d) => (
              <li key={d.id}>
                <Link to={`/customers/${d.id}`} className="rank-row">
                  <span className="rank-bar" style={{ width: `${((Number(d.balance) || 0) / biggest) * 100}%` }} />
                  <span className="rank-name">
                    {d.name}
                    {d.oldestUnpaidDays !== null && d.oldestUnpaidDays !== undefined && (
                      <span className="rank-sub muted">{unpaidText(t, d.oldestUnpaidDays)}</span>
                    )}
                  </span>
                  <span className="rank-amount owe" dir="ltr">
                    {formatMoney(d.balance)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

// "Unpaid for 12 days" / "Unpaid for 1 day" / "Since today"
function unpaidText(t, days) {
  if (days <= 0) return t('dashUnpaidToday');
  return fill(t(days === 1 ? 'dashUnpaidDay' : 'dashUnpaidDays'), { n: days });
}

// Money that came in (payments), between two optional dates. Reloads when either date changes.
function Collected() {
  const { t } = useLanguage();
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const requestKey = `${from}|${to}`;
  const [result, setResult] = useState({ key: null, data: null, error: '' });

  useEffect(() => {
    let ignore = false; // a newer choice of dates replaced this request

    async function load() {
      try {
        const params = new URLSearchParams();
        if (from) params.set('from', from);
        if (to) params.set('to', to);
        const query = params.toString();
        const data = await api(`/dashboard/collected${query ? `?${query}` : ''}`);
        if (!ignore) setResult({ key: requestKey, data, error: '' });
      } catch (err) {
        // keep the old numbers (if any) so the card does not jump
        if (!ignore) setResult((old) => ({ key: requestKey, data: old.data, error: err.message }));
      }
    }
    load();

    return () => {
      ignore = true;
    };
  }, [from, to, requestKey]);

  const loading = result.key !== requestKey;
  const error = result.key === requestKey ? result.error : '';
  const data = result.data;

  return (
    <section>
      <h2 className="section-title">{t('dashCollected')}</h2>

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

      {error && !data && <ErrorMessage message={error} onRetry={() => setFrom((f) => f)} />}
      {!error && !data && <Loading />}
      {error && data && <p className="error" role="alert">{error}</p>}

      {data && (
        <div className={`balance-card collected-card${loading ? ' is-loading' : ''}`} aria-busy={loading} aria-live="polite">
          <span className="balance-amount clear" dir="ltr">
            {formatMoney(data.totalCollected)}
          </span>
          <span className="dash-line">
            {data.paymentCount === 0
              ? t('dashNoPayments')
              : fill(t(data.paymentCount === 1 ? 'dashPayment' : 'dashPayments'), { n: data.paymentCount })}
          </span>
        </div>
      )}
    </section>
  );
}
