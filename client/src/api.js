// The ONE place that talks to the server.
// Every screen uses api('/path') so the login token is added automatically
// and errors always come back as a readable message.

import { getItem, setItem, removeItem } from './utils/storage';

const TOKEN_KEY = 'gk_token';

export const getToken = () => getItem(TOKEN_KEY);
export const setToken = (token) => setItem(TOKEN_KEY, token);
export const clearToken = () => removeItem(TOKEN_KEY);

// An error that carries the HTTP status (400, 401, 404, 409...)
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// The login context registers a function here. We call it when the server
// says our token is no longer valid, so the user is logged out everywhere.
let onUnauthorized = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Usage:  api('/customers')
//         api('/customers', { method: 'POST', body: { name: 'Ali' } })
export async function api(path, { method = 'GET', body } = {}) {
  const token = getToken();

  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch only throws when the server cannot be reached at all
    throw new ApiError('Cannot reach the server. Check your internet.', 0);
  }

  // Read the reply as text first, then try to turn it into JSON
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text; // not JSON (e.g. the health check just says "ok")
  }

  if (!res.ok) {
    // Token was sent but rejected -> log the user out
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();
    const message = (data && data.message) || 'Something went wrong. Please try again.';
    throw new ApiError(message, res.status);
  }

  return data;
}
