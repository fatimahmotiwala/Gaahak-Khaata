// Money is stored as WHOLE PAISA (Rs 450.25 -> 45025) so no floating-point maths ever touches it.
// The API speaks rupees.paisa (450.25). Convert only here, at the edges.

// Rupees sent by the client -> whole paisa, or null if it is not valid money.
// Valid: a number, at least Rs 0.01, at most 2 decimal places.
function toPaisa(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const paisa = Math.round(value * 100);
  if (paisa < 1) return null;                                // zero, negative, or under 1 paisa
  if (Math.abs(value * 100 - paisa) > 1e-6) return null;     // more than 2 decimal places
  if (!Number.isSafeInteger(paisa)) return null;
  return paisa;
}

// Whole paisa from the database -> rupees.paisa for the client. Leaves undefined/null alone.
function toRupees(paisa) {
  return paisa === undefined || paisa === null ? paisa : paisa / 100;
}

module.exports = { toPaisa, toRupees };
