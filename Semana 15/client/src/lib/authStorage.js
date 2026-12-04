export const AUTH_STORAGE_KEY = "dae15.auth";

export const EMPTY_AUTH = { access: null, refresh: null, user: null };

export function readAuth() {
  if (typeof window === "undefined" || !window.localStorage) return EMPTY_AUTH;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return EMPTY_AUTH;
    const parsed = JSON.parse(raw);
    if (!parsed?.access || !parsed?.refresh || !parsed?.user) return EMPTY_AUTH;
    return { access: parsed.access, refresh: parsed.refresh, user: parsed.user };
  } catch {
    return EMPTY_AUTH;
  }
}

export function writeAuth(auth) {
  if (typeof window === "undefined" || !window.localStorage) return;
  if (!auth?.access || !auth?.refresh || !auth?.user) {
    window.localStorage.removeItem(AUTH_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({ access: auth.access, refresh: auth.refresh, user: auth.user }),
  );
}

export function clearAuth() {
  if (typeof window === "undefined" || !window.localStorage) return;
  window.localStorage.removeItem(AUTH_STORAGE_KEY);
}
