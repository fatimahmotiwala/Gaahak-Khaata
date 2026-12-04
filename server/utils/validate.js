// Every input limit and rule the server enforces, in ONE place (rule 6: never trust the browser).
// Each check returns an error message (string) for the first problem, or null if the input is fine.
// Routes use it like this:
//     const problem = checkShopName(name) || checkPhone(phone);
//     if (problem) return res.status(400).json({ message: problem });
//
// If you change a limit here, tell Prabha: the same numbers live in client/src/utils/validation.js
// and in the error texts in client/src/i18n.js.

const LIMITS = {
  SHOP_NAME_MAX: 75,
  CUSTOMER_NAME_MAX: 50,
  CUSTOMER_NOTES_MAX: 300,
  VOID_REASON_MAX: 100,
  PIN_MIN: 6,
  PIN_MAX: 10
};

// Dates are calendar days in the shop's own time zone. Pakistan has no daylight saving.
const TIME_ZONE = 'Asia/Karachi';

const PHONE_RE = /^03\d{9}$/;                                 // 11 digits, starts with 03
const PIN_RE = new RegExp(`^\\d{${LIMITS.PIN_MIN},${LIMITS.PIN_MAX}}$`);

// ---- Cleaning (these never reject, they only tidy) ----

// Anything that is not a string becomes '' (this also blocks injected objects like { $gt: '' })
const text = (v) => (typeof v === 'string' ? v.trim() : '');

// "0300-123 4567" -> "03001234567". Removes every dash and space.
const cleanPhone = (v) => text(v).replace(/[\s-]/g, '');

// ---- Checks ----

const tooLong = (label, max) => `${label} can be at most ${max} characters`;

function checkShopName(name) {
  if (!name) return 'Shop name is required';
  if (name.length > LIMITS.SHOP_NAME_MAX) return tooLong('Shop name', LIMITS.SHOP_NAME_MAX);
  return null;
}

// Pass an already-cleaned phone (see cleanPhone)
function checkPhone(phone) {
  return PHONE_RE.test(phone) ? null : 'Enter an 11-digit phone number starting with 03';
}

// For a customer's phone: empty is fine, otherwise it must be a valid phone
function checkOptionalPhone(phone) {
  return phone === '' ? null : checkPhone(phone);
}

// The PIN is sent in the `password` field. Digits only, 6 to 10 long.
// It may not be the owner's phone number, or any run of digits taken from it
// (for example the last 6 digits), because that is the first thing anyone would guess.
function checkPin(pin, ownerPhone) {
  if (!PIN_RE.test(pin)) {
    return `PIN must be ${LIMITS.PIN_MIN} to ${LIMITS.PIN_MAX} digits (numbers only)`;
  }
  if (ownerPhone && ownerPhone.includes(pin)) return 'PIN cannot be your phone number';
  return null;
}

function checkCustomerName(name) {
  if (!name) return 'Name is required';
  if (name.length > LIMITS.CUSTOMER_NAME_MAX) return tooLong('Name', LIMITS.CUSTOMER_NAME_MAX);
  return null;
}

function checkCustomerNotes(notes) {
  return notes.length > LIMITS.CUSTOMER_NOTES_MAX ? tooLong('Notes', LIMITS.CUSTOMER_NOTES_MAX) : null;
}

function checkVoidReason(reason) {
  if (!reason) return 'A reason is required';
  if (reason.length > LIMITS.VOID_REASON_MAX) return tooLong('Reason', LIMITS.VOID_REASON_MAX);
  return null;
}

// ---- Dates ----

// Today's date in Pakistan as "YYYY-MM-DD". Not the server's own date: a server running in UTC
// is still on "yesterday" between midnight and 5 am in Pakistan, and would reject a real "today".
function todayInPakistan() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TIME_ZONE }); // en-CA prints YYYY-MM-DD
}

// Both are YYYY-MM-DD, so plain string comparison is also date comparison
function isFutureDay(date) {
  return date > todayInPakistan();
}

// True only for a real calendar day written YYYY-MM-DD (rejects 2026-02-31, 2026-13-01, 26-1-1)
function isRealDay(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === mo - 1 && t.getUTCDate() === d;
}

// Reads the optional ?from= and ?to= (both inclusive, YYYY-MM-DD) from a query string.
// Returns { from, to } ('' = no limit on that side) or { error: 'plain words' }.
function readDateRange(query) {
  // Anything that is not a plain string (?from[$gt]=x or ?from=a&from=b) is rejected, never passed on
  const read = (v) => (v === undefined ? '' : typeof v === 'string' ? v.trim() : null);
  const from = read(query.from);
  const to = read(query.to);
  if (from === null || (from && !isRealDay(from))) return { error: 'from must be a real date like 2026-11-01' };
  if (to === null || (to && !isRealDay(to))) return { error: 'to must be a real date like 2026-11-30' };
  if (from && to && from > to) return { error: 'from cannot be later than to' };
  return { from, to };
}

// Whole days from date a to date b (both YYYY-MM-DD). Negative if b is before a.
function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

module.exports = {
  LIMITS, PHONE_RE,
  text, cleanPhone,
  checkShopName, checkPhone, checkOptionalPhone, checkPin,
  checkCustomerName, checkCustomerNotes, checkVoidReason,
  todayInPakistan, isFutureDay, isRealDay, readDateRange, daysBetween
};