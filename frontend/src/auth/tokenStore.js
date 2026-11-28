const TOKEN_STORAGE_KEY = 'staykhoj_auth_token_v1';

let cachedToken = null;
let hasHydrated = false;

function readStorageToken() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    return window.localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getToken() {
  if (!hasHydrated) {
    cachedToken = readStorageToken();
    hasHydrated = true;
  }
  return cachedToken;
}

export function setToken(token) {
  cachedToken = typeof token === 'string' && token.trim() ? token.trim() : null;
  hasHydrated = true;
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    if (cachedToken) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, cachedToken);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage failures in restricted browser modes
  }
}

export function clearToken() {
  setToken(null);
}
