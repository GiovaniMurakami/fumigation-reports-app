import { createContext, useContext, useEffect, useState } from "react";
import { queryClient } from "../lib/queryClient";
import { clearViewMemory } from "../lib/viewMemory";
import { logout as logoutRequest } from "../services/authApi";
import { authStore, ensureFreshAuth } from "../services/httpClient";
import { clearUserStorage, discardLegacyUserStorage } from "./session";

const AuthContext = createContext(null);
const LOGOUT_TIMEOUT_MS = 3000;

/** A stored refresh token without an access token in memory (page load): restore before rendering guarded pages. */
const needsRestore = () => {
  const session = authStore.get();
  return Boolean(session?.refreshToken && !session.token);
};

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(authStore.get);
  const [restoring, setRestoring] = useState(needsRestore);
  useEffect(() => authStore.subscribe((next) => {
    if (!next) queryClient.clear();
    setAuth(next);
  }), []);
  useEffect(() => {
    discardLegacyUserStorage();
    if (!needsRestore()) return undefined;
    let active = true;
    ensureFreshAuth()
      .catch(() => {})
      .finally(() => {
        if (active) setRestoring(false);
      });
    return () => {
      active = false;
    };
  }, []);
  const login = (value) => { clearViewMemory(); authStore.set(value); setAuth(authStore.get()); };
  const logout = async () => {
    const refreshToken = authStore.get()?.refreshToken;
    if (refreshToken) await logoutRequest(refreshToken, { timeoutMs: LOGOUT_TIMEOUT_MS }).catch(() => {});
    clearUserStorage();
    clearViewMemory();
    authStore.clear();
    queryClient.clear();
    setAuth(null);
  };
  return <AuthContext.Provider value={{ auth, restoring, login, logout }}>{children}</AuthContext.Provider>;
}

/**
 * `restoring`: true while the access token is being obtained from the stored
 * refresh token on page load (`auth` already holds the stored `usuario`).
 * @returns {{ auth: object|null, restoring: boolean, login: (session) => void, logout: () => Promise<void> }}
 */
export const useAuth = () => useContext(AuthContext);
