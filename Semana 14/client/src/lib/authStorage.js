export const AUTH_STORAGE_KEY = "dae14.auth";

export const EMPTY_AUTH = { token: null, user: null };

export function readAuth() {
  if (typeof window === "undefined" || !window.localStorage) return EMPTY_AUTH;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return EMPTY_AUTH;
    const parsed = JSON.parse(raw);
    if (!parsed?.token || !parsed?.user) return EMPTY_AUTH;
    return { token: parsed.token, user: parsed.user };
  } catch {
    return EMPTY_AUTH;
  }
}

export function writeAuth(auth) {
  if (typeof window === "undefined" || !window.localStorage) return;
  if (!auth?.token || !auth?.user) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ token: auth.token, user: auth.user }),
  );
}

export function clearAuth() {
  if (typeof window === "undefined" || !window.localStorage) return;
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}
