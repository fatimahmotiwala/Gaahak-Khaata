// Helpers for showing money, dates and phone numbers.

// ---- Money ----
// The server sends rupees, and can include paisa (450.25).
//   12500 -> "Rs 12,500"      450.5 -> "Rs 450.50"      450.25 -> "Rs 450.25"
// Whole amounts show no decimals; anything with paisa always shows exactly 2, so columns line up.
export function formatMoney(amount) {
  const n = Number(amount) || 0;
  const options = Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 };
  return `Rs ${n.toLocaleString('en-PK', options)}`;
}

// ---- Dates ----
// An entry's date is a calendar DAY (like "2025-11-03"), not a time.
// We read the year/month/day ourselves so time zones can never shift it.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// "2025-11-03" -> "3 Nov 2025"
export function formatDate(value) {
  if (!value) return '';
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return '';
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

// Today's date on THIS device as "YYYY-MM-DD" (used as the default in forms)
export function todayISO() {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

// ---- Phone numbers (Pakistan) ----
// We store phones as 11 digits starting with 03, e.g. "03001234567".

// Cleans whatever the user typed: "0300-123 4567", "+92 300 1234567", "923001234567"
// all become "03001234567".
export function normalizePhone(input) {
  let digits = String(input || '').replace(/\D/g, ''); // keep digits only
  if (digits.startsWith('92')) digits = '0' + digits.slice(2); // 92300... -> 0300...
  return digits;
}

// Rules: exactly 11 digits starting with 03. One dash is allowed (0300-1234567 is 12 characters).
// Spaces, letters and "+92" are not accepted.
export const PHONE_MAX_LENGTH = 12;

export function isValidPhone(input) {
  const text = String(input || '').trim();
  if (!/^[\d-]+$/.test(text) || (text.match(/-/g) || []).length > 1) return false;
  return /^03\d{9}$/.test(text.replace('-', ''));
}

// Used while typing in a phone box: keeps digits only (max 11) and adds the dash by itself.
//   "03001" -> "0300-1"      "0300-1234567" -> "0300-1234567"      "abc" -> ""
export function typePhone(input) {
  let digits = String(input || '').replace(/\D/g, '');
  if (digits.startsWith('92')) digits = '0' + digits.slice(2); // pasted "+92 300..." -> "0300..."
  digits = digits.slice(0, 11);
  return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
}

// "03001234567" -> "0300-1234567" (easier to read)
export function formatPhone(input) {
  const p = normalizePhone(input);
  return p.length === 11 ? `${p.slice(0, 4)}-${p.slice(4)}` : p;
}

// WhatsApp links need the international form without + or 0:
// "03001234567" -> "923001234567"
export function toWhatsAppNumber(input) {
  const p = normalizePhone(input);
  return p.startsWith('0') ? `92${p.slice(1)}` : p;
}

// A link that opens WhatsApp with a message already typed
export function whatsappLink(phone, message) {
  return `https://wa.me/${toWhatsAppNumber(phone)}?text=${encodeURIComponent(message)}`;
}
