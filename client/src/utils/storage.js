// Small helpers for localStorage.
// Browsers can block storage (e.g. private mode), so every call is wrapped
// in try/catch and the app still works without it.

export function getItem(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function setItem(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore: storage not available
  }
}

export function removeItem(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    // ignore: storage not available
  }
}
