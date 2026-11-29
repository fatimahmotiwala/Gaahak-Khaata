// The three states EVERY screen needs: loading, empty, error.
// Never leave a blank white page; show one of these instead.

import { useLanguage } from '../hooks/useLanguage';

// Shown while a request is in flight
export function Loading() {
  const { t } = useLanguage();
  return (
    <p className="state" role="status">
      {t('loading')}
    </p>
  );
}

// Shown when there is nothing to list, e.g. <Empty text="No customers found. Tap Add to create one." />
export function Empty({ text }) {
  return <p className="state">{text}</p>;
}

// Shown when a request failed. Pass onRetry to show a "Try again" button.
export function ErrorMessage({ message, onRetry }) {
  const { t } = useLanguage();
  return (
    <div className="state" role="alert">
      <p className="error">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-ghost" onClick={onRetry}>
          {t('tryAgain')}
        </button>
      )}
    </div>
  );
}
