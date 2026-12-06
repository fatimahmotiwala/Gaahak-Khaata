// The PUBLIC statement page: a customer opens the link the shopkeeper sent (no login).
// It only reads. The server sends just: shop name, customer name, what is unpaid, payments, total.
// See docs/SHARE_API.md.

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { useLanguage } from '../hooks/useLanguage';
import { formatDate, formatMoney } from '../utils/format';
import { fill, showNote } from '../utils/text';
import LanguageOptions from '../components/LanguageOptions';
import FlagString from '../components/FlagString';
import { ErrorMessage, Loading } from '../components/States';

export default function Statement() {
  const { token } = useParams();
  const { t } = useLanguage();

  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${token}|${reloadKey}`;
  const [result, setResult] = useState({ key: null, data: null, status: 0, error: '' });

  // Tell search engines not to list this page, and remove the tag when leaving it
  useEffect(() => {
    const tag = document.createElement('meta');
    tag.name = 'robots';
    tag.content = 'noindex';
    document.head.appendChild(tag);
    return () => tag.remove();
  }, []);

  useEffect(() => {
    let ignore = false;

    async function load() {
      try {
        const data = await api(`/statements/${encodeURIComponent(token)}`);
        if (!ignore) setResult({ key: requestKey, data, status: 200, error: '' });
      } catch (err) {
        if (!ignore) setResult({ key: requestKey, data: null, status: err.status || 0, error: err.message });
      }
    }
    load();

    return () => {
      ignore = true;
    };
  }, [token, requestKey]);

  const loading = result.key !== requestKey;
  const data = loading ? null : result.data;
  const notValid = !loading && result.status === 404; // wrong, replaced or switched-off link

  return (
    <>
      <FlagString />
      <main className="page statement">
      {loading && <Loading />}

      {notValid && (
        <div className="state">
          <p className="error">{t('stInvalid')}</p>
        </div>
      )}

      {!loading && !data && !notValid && (
        <ErrorMessage message={result.error} onRetry={() => setReloadKey((k) => k + 1)} />
      )}

      {data && <StatementBody data={data} />}

      <div className="statement-lang">
        <LanguageOptions />
      </div>
      </main>
    </>
  );
}

function StatementBody({ data }) {
  const { t } = useLanguage();
  const owed = Number(data.totalOwed) || 0;
  const advance = Number(data.advance) || 0;

  return (
    <>
      <h1 className="statement-shop">{data.shopName}</h1>
      <p className="statement-title">{fill(t('stAccountOf'), { name: data.customerName })}</p>
      <p className="muted" dir="ltr">
        {fill(t('stAsOf'), { date: formatDate(data.date) })}
      </p>

      {/* The big total */}
      <div className="balance-card" aria-live="polite">
        {owed > 0 ? (
          <>
            <span className="balance-amount owe" dir="ltr">
              {formatMoney(owed)}
            </span>
            <span className="balance-word owe">{t('stToPay')}</span>
          </>
        ) : advance > 0 ? (
          <>
            <span className="balance-amount clear" dir="ltr">
              {formatMoney(advance)}
            </span>
            <span className="balance-word clear">{t('advance')}</span>
          </>
        ) : (
          <span className="balance-word clear">{t('stClear')}</span>
        )}
      </div>

      {data.unpaid.length > 0 && (
        <>
          <h2 className="section-title">{t('stUnpaid')}</h2>
          <ul className="entry-list">
            {data.unpaid.map((row, i) => (
              <li key={i}>
                <div className="entry">
                  <div className="entry-top">
                    <span className="entry-date" dir="ltr">
                      {formatDate(row.date)}
                    </span>
                    <span className="entry-amount owe" dir="ltr">
                      {formatMoney(row.remaining)}
                    </span>
                  </div>
                  <div className="entry-mid">
                    <span className="entry-note">{showNote(row.note, t) || t('credit')}</span>
                    {/* A part-paid credit: show how much it was */}
                    {row.remaining < row.amount && (
                      <span className="entry-balance muted" dir="ltr">
                        {fill(t('stOf'), { amount: formatMoney(row.amount) })}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="section-title">{t('stPayments')}</h2>
      {data.payments.length === 0 ? (
        <p className="muted">{t('stNoPayments')}</p>
      ) : (
        <ul className="entry-list">
          {data.payments.map((row, i) => (
            <li key={i}>
              <div className="entry">
                <div className="entry-top">
                  <span className="entry-date" dir="ltr">
                    {formatDate(row.date)}
                  </span>
                  <span className="entry-amount clear" dir="ltr">
                    {formatMoney(row.amount)}
                  </span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
