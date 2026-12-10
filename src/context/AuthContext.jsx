import { createContext, useContext, useEffect, useState } from "react";
import { queryClient } from "../lib/queryClient";
import { logout as logoutRequest } from "../services/authApi";
import { authStore } from "../services/httpClient";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(authStore.get());
  useEffect(() => authStore.subscribe((next) => {
    if (!next) queryClient.clear();
    setAuth(next);
  }), []);
  const login = (value) => { authStore.set(value); setAuth(value); };
  const logout = () => {
    const refreshToken = authStore.get()?.refreshToken;
    if (refreshToken) void logoutRequest(refreshToken).catch(() => {});
    authStore.clear();
    queryClient.clear();
    setAuth(null);
  };
  return <AuthContext.Provider value={{ auth, login, logout }}>{children}</AuthContext.Provider>;
}

/** @returns {{ auth: object|null, login: (session) => void, logout: () => void }} */
export const useAuth = () => useContext(AuthContext);
