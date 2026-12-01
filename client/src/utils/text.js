// Puts values into a sentence from i18n.js:  fill('Account of {name}', { name: 'Ali' }) -> 'Account of Ali'
export function fill(template, values) {
  return String(template).replace(/\{(\w+)\}/g, (match, key) => (key in values ? values[key] : match));
}
