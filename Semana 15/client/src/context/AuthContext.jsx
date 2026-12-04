import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { clearAuth, EMPTY_AUTH, readAuth, writeAuth } from "../lib/authStorage.js";
import { authService } from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readAuth);

  useEffect(() => {
    if (auth.access && auth.refresh && auth.user) writeAuth(auth);
    else clearAuth();
  }, [auth]);

  useEffect(() => {
    const onUnauthorized = () => {
      clearAuth();
      setAuth(EMPTY_AUTH);
    };
    window.addEventListener("dae15:unauthorized", onUnauthorized);
    return () => window.removeEventListener("dae15:unauthorized", onUnauthorized);
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await authService.login(username, password);
    const next = { access: data.access, refresh: data.refresh, user: data.user };
    writeAuth(next);
    setAuth(next);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (auth.access) await authService.logout();
    } catch {
      // The token may have expired or been deleted on the server already.
    } finally {
      clearAuth();
      setAuth(EMPTY_AUTH);
    }
  }, [auth.access]);

  const value = useMemo(
    () => ({
      ...auth,
      isAuthenticated: Boolean(auth.access && auth.user),
      login,
      logout,
    }),
    [auth, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return value;
}
