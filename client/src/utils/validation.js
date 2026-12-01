// Checks the forms BEFORE sending them to the server.
// Each function returns the i18n KEY of the first problem it finds
// (the screen turns it into text with t()), or null if everything is fine.
// The server checks everything again too, because it never trusts the browser.

import { isValidPhone } from './format';

// Limits. The same numbers are used for maxLength on the input boxes.
// If you change them, change the numbers in the error texts in i18n.js too.
export const MIN_PASSWORD_LENGTH = 8;
export const MAX_PASSWORD_LENGTH = 64;
export const MAX_SHOP_NAME_LENGTH = 50;

export function validateLogin({ phone, password }) {
  if (!isValidPhone(phone)) return 'errPhone';
  if (!password) return 'errPasswordEmpty';
  return null;
}

export function validateSignup({ shopName, phone, password }) {
  const nameProblem = validateShopName(shopName);
  if (nameProblem) return nameProblem;
  if (!isValidPhone(phone)) return 'errPhone';
  if (password.length < MIN_PASSWORD_LENGTH) return 'errPasswordShort';
  // Basic strength rule: at least one letter and one number
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) return 'errPasswordRules';
  return null;
}

// Used by Signup and by "Add shop"
export function validateShopName(shopName) {
  const name = shopName.trim();
  if (!name) return 'errShopName';
  if (name.length > MAX_SHOP_NAME_LENGTH) return 'errShopLong';
  return null;
}
