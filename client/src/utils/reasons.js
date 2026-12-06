// Quick-pick reasons for a credit (Ration, Dawa, ...), shown as one-tap buttons under the reason box.
// The SERVER keeps each shop's most used reasons (GET /api/entries/reasons), so every phone sees the same list.

import { isOpeningNote } from './text';

// The reasons to show as buttons.
//   serverReasons = this shop's most used reasons, most used first (from the server)
//   historyNotes  = reasons already written on THIS customer's credits
//   defaults      = starter words, used only to fill up to "minimum" buttons
// "Sabzi" and "sabzi" count as the same word; the first spelling is kept.
export function suggestedReasons(serverReasons = [], historyNotes = [], defaults = [], { max = 8, minimum = 4 } = {}) {
  const list = [];
  const add = (value) => {
    const text = String(value || '').trim();
    if (text && !isOpeningNote(text) && !list.some((r) => r.toLowerCase() === text.toLowerCase())) list.push(text);
  };

  serverReasons.forEach(add);
  historyNotes.forEach(add);

  // Few reasons so far: add starter words until there are enough
  for (const word of defaults) {
    if (list.length >= minimum) break;
    add(word);
  }
  return list.slice(0, max);
}
