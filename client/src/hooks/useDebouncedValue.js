// Makes live search "polite" (called debouncing):
// the returned value only changes after the input has stayed the same for `delay` milliseconds.
// Every new keystroke cancels the old timer and starts a new one, so while someone is typing
// fast the server is NOT asked anything. It is asked once, when they pause.
//
// Usage:  const searchForServer = useDebouncedValue(searchText, 300);

import { useEffect, useState } from 'react';

export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer); // a new keystroke cancels the old timer
  }, [value, delay]);

  return debounced;
}
