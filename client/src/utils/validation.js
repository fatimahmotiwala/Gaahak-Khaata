// Checks the forms BEFORE sending them to the server.
// Each function returns the i18n KEY of the first problem it finds
// (the screen turns it into text with t()), or null if everything is fine.
// The server checks everything again too, because it never trusts the browser.

import { isValidPhone } from './format';

// Limits. The same numbers are used for maxLength on the input boxes.
// If you change them, change the numbers in the error texts in i18n.js too.
// The login secret is a numeric PIN (the request field is still called "password").
export const MIN_PASSWORD_LENGTH = 6;
export const MAX_PASSWORD_LENGTH = 10;
export const MAX_SHOP_NAME_LENGTH = 75;
export const MAX_CUSTOMER_NAME_LENGTH = 50;
export const MAX_CUSTOMER_NOTES_LENGTH = 300;

export function validateLogin({ phone, password }) {
  if (!isValidPhone(phone)) return 'errPhone';
  if (!password) return 'errPasswordEmpty';
  return null;
}

export function validateSignup({ shopName, phone, password }) {
  const nameProblem = validateShopName(shopName);
  if (nameProblem) return nameProblem;
  if (!isValidPhone(phone)) return 'errPhone';
  // PIN: digits only, 6 to 10 long
  if (!/^\d+$/.test(password) || password.length < MIN_PASSWORD_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    return 'errPasswordShort';
  }
  // The PIN may not be the phone number, or any run of digits from it (the first thing anyone would guess)
  if (phone.replace(/[\s-]/g, '').includes(password)) return 'errPasswordRules';
  return null;
}

// Used by Signup and by "Add shop"
export function validateShopName(shopName) {
  const name = shopName.trim();
  if (!name) return 'errShopName';
  if (name.length > MAX_SHOP_NAME_LENGTH) return 'errShopLong';
  return null;
}
