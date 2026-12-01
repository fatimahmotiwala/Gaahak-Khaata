// Checks the forms BEFORE sending them to the server.
// Each function returns the i18n KEY of the first problem it finds
// (the screen turns it into text with t()), or null if everything is fine.
// The server checks everything again too, because it never trusts the browser.

import { isValidPhone } from './format';

// If you switch to a PIN, change this number (and the errPasswordShort text in i18n.js)
export const MIN_PASSWORD_LENGTH = 8;

export function validateLogin({ phone, password }) {
  if (!isValidPhone(phone)) return 'errPhone';
  if (!password) return 'errPasswordEmpty';
  return null;
}

export function validateSignup({ shopName, phone, password }) {
  if (!shopName.trim()) return 'errShopName';
  if (!isValidPhone(phone)) return 'errPhone';
  if (password.length < MIN_PASSWORD_LENGTH) return 'errPasswordShort';
  return null;
}
