import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  authApi,
  loadStoredAuth,
  refreshTokens,
  clearStoredAuth,
} from "../lib/api";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while restoring the session

  // Restore the session on first load (validates the stored access token)
  useEffect(() => {
    let cancelled = false;

    const restore = async () => {
      const stored = loadStoredAuth();
      if (!stored) {
        setLoading(false);
        return;
      }

      try {
        // Refresh proactively (no-op if the access token is still fresh)
        const refreshed = await refreshTokens();
        if (cancelled) return;

        if (refreshed) {
          setUser(refreshed.user);
        } else {
          // Token still fresh: verify it is accepted by the server
          try {
            const me = await authApi.me();
            if (!cancelled) setUser(me);
          } catch {
            clearStoredAuth();
          }
        }
      } catch {
        if (!cancelled) clearStoredAuth();
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    restore();
    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    const { user: loggedInUser } = await authApi.login({ email, password });
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async (payload) => {
    const { user: newUser } = await authApi.register(payload);
    setUser(newUser);
    return newUser;
  }, []);

  const logout = useCallback(async ({ logoutAll = false } = {}) => {
    await authApi.logout({ logoutAll });
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, isAuthenticated: !!user }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};

export default AuthProvider;
