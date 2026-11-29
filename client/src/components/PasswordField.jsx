// A password box with a Show / Hide button.
// Typing a password you cannot see is hard on a phone, so people can peek.
// (This also means we do not need a "confirm password" box.)

import { useId, useState } from 'react';
import { useLanguage } from '../hooks/useLanguage';

export default function PasswordField({ label, ...inputProps }) {
  const [visible, setVisible] = useState(false);
  const { t } = useLanguage();
  const id = useId(); // links the label to the input

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-row">
        {/* dir="ltr": passwords are typed left to right, even on the Urdu (right to left) page */}
        <input id={id} type={visible ? 'text' : 'password'} dir="ltr" {...inputProps} />
        <button type="button" className="chip" onClick={() => setVisible(!visible)}>
          {visible ? t('hide') : t('show')}
        </button>
      </div>
    </div>
  );
}
