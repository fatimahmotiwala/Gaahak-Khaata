// A panel that slides up from the bottom of the screen.
// Reused for EVERY form: add customer, add credit, add payment...
//
// Usage:
//   <BottomSheet open={showForm} title="Add credit" onClose={() => setShowForm(false)}>
//     ...form goes here...
//   </BottomSheet>

import { useEffect } from 'react';
import { useLanguage } from '../hooks/useLanguage';

export default function BottomSheet({ open, title, onClose, children }) {
  const { t } = useLanguage();

  // Close when the Escape key is pressed
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    // Tapping the dark area outside the panel closes it
    <div className="sheet-backdrop" onClick={onClose}>
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()} // taps inside should NOT close it
      >
        <div className="sheet-header">
          <h2>{title}</h2>
          <button type="button" className="chip" onClick={onClose}>
            {t('close')}
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
