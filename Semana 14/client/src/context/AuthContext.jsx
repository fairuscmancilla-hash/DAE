import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { clearAuth, EMPTY_AUTH, readAuth, writeAuth } from "../lib/authStorage.js";
import { authService } from "../services/authService.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(readAuth);

  useEffect(() => {
    if (auth.token && auth.user) writeAuth(auth);
    else clearAuth();
  }, [auth]);

  useEffect(() => {
    const onUnauthorized = () => setAuth(EMPTY_AUTH);
    window.addEventListener("dae14:unauthorized", onUnauthorized);
    return () => window.removeEventListener("dae14:unauthorized", onUnauthorized);
  }, []);

  const login = useCallback(async (username, password) => {
    const data = await authService.login(username, password);
    const next = { token: data.token, user: data.user };
    writeAuth(next);
    setAuth(next);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (auth.token) await authService.logout();
    } catch {
      // The token may have expired or been deleted on the server already.
    } finally {
      clearAuth();
      setAuth(EMPTY_AUTH);
    }
  }, [auth.token]);

  const value = useMemo(
    () => ({
      ...auth,
      isAuthenticated: Boolean(auth.token && auth.user),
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
