// Remembers the reasons each SHOP uses for credits (Ration, Dawa, ...), so the most used ones
// can be offered as one-tap buttons. Every shop has its own list.
// Saved on this device only (localStorage). If a different phone is used, the list starts again
// (reasons already in a customer's history are still offered).

import { getItem, setItem } from './storage';

const MAX_SAVED = 30; // keep the list short

const keyFor = (shopId) => `gk_reasons_${shopId}`;

// { "ration": { text: "Ration", count: 5 }, ... }   (the key ignores capital letters)
function load(shopId) {
  try {
    const data = JSON.parse(getItem(keyFor(shopId)) || '{}');
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

// Call after a credit is saved
export function rememberReason(shopId, reason) {
  const text = String(reason || '').trim();
  if (!shopId || !text) return;
  const data = load(shopId);
  const id = text.toLowerCase();
  data[id] = { text: data[id]?.text || text, count: (data[id]?.count || 0) + 1 };

  // Too many? drop the ones used least
  const ids = Object.keys(data);
  if (ids.length > MAX_SAVED) {
    ids.sort((a, b) => data[b].count - data[a].count);
    ids.slice(MAX_SAVED).forEach((k) => delete data[k]);
  }
  setItem(keyFor(shopId), JSON.stringify(data));
}

// The reasons to show as buttons: most used first.
//   historyNotes = reasons already written on this customer's credits (so they show even on a new device)
//   defaults     = starter words, used only to fill up to "minimum" buttons
export function suggestedReasons(shopId, historyNotes = [], defaults = [], { max = 8, minimum = 4 } = {}) {
  const data = load(shopId);
  const found = new Map(); // lower-case id -> { text, count }
  Object.entries(data).forEach(([id, v]) => found.set(id, { text: v.text, count: v.count }));

  historyNotes.forEach((note) => {
    const text = String(note || '').trim();
    if (!text) return;
    const id = text.toLowerCase();
    if (!found.has(id)) found.set(id, { text, count: 1 });
  });

  const list = [...found.values()].sort((a, b) => b.count - a.count).map((r) => r.text);

  // Few reasons so far: add starter words until there are enough
  for (const word of defaults) {
    if (list.length >= minimum) break;
    if (!list.some((r) => r.toLowerCase() === word.toLowerCase())) list.push(word);
  }
  return list.slice(0, max);
}
