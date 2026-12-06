import { dictionaries } from '../i18n';

// Puts values into a sentence from i18n.js:  fill('Account of {name}', { name: 'Ali' }) -> 'Account of Ali'
export function fill(template, values) {
  return String(template).replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}

// The "Previous balance" note is saved in the language the app was in at the time.
// When showing a note, if it is one of those spellings, show it in the CURRENT language instead.
const OPENING_NOTES = Object.values(dictionaries).map((d) => d.openingNote);

export function showNote(note, t) {
  return OPENING_NOTES.includes(note) ? t('openingNote') : note;
}

// True for the starting-balance note (it is not something the customer bought, so it is never a quick-pick reason)
export function isOpeningNote(note) {
  return OPENING_NOTES.includes(String(note || '').trim());
}
