"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import type { AuthResponse, AuthUser, Role } from "@/types/aml";
import {
  ApiClientError,
  login as loginRequest,
  logoutSession,
  refreshSession,
  setAuthBridge
} from "@/lib/api";
import { SESSION_STORAGE_KEY } from "@/lib/session-storage";

const STORAGE_KEY = SESSION_STORAGE_KEY;
const HINT_COOKIE = "finsar_session";
const IDLE_LIMIT_MS = 30 * 60 * 1000;
const IDLE_WARNING_MS = 28 * 60 * 1000;
const EXPIRY_WARNING_MS = 2 * 60 * 1000;

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

interface StoredSession {
  accessToken: string;
  user: AuthUser;
  expiresAt: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  status: AuthStatus;
  expiresAt: number | null;
  expiresInSeconds: number | null;
  sessionWarning: "expiry" | "idle" | null;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<string | null>;
  dismissWarning: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

function readStored(): StoredSession | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredSession;
    if (!parsed.accessToken || !parsed.user || !parsed.expiresAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

function persist(session: StoredSession): void {
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

function clearStored(): void {
  window.sessionStorage.removeItem(STORAGE_KEY);
}

function setHintCookie(present: boolean): void {
  if (present) {
    document.cookie = `${HINT_COOKIE}=1; path=/; max-age=604800; SameSite=Lax`;
  } else {
    document.cookie = `${HINT_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

function toStored(response: AuthResponse): StoredSession {
  return {
    accessToken: response.accessToken,
    user: response.user,
    expiresAt: Date.now() + response.expiresIn * 1000
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [session, setSession] = React.useState<StoredSession | null>(null);
  const [status, setStatus] = React.useState<AuthStatus>("loading");
  const [sessionWarning, setSessionWarning] = React.useState<"expiry" | "idle" | null>(null);
  const [now, setNow] = React.useState(() => Date.now());
  const tokenRef = React.useRef<string | null>(null);
  const refreshPromise = React.useRef<Promise<string | null> | null>(null);
  const lastActivity = React.useRef<number>(0);
  const mounted = React.useRef(true);

  React.useEffect(() => {
    tokenRef.current = session?.accessToken ?? null;
  }, [session]);

  const applySession = React.useCallback((next: StoredSession) => {
    persist(next);
    setHintCookie(true);
    setSession(next);
    setStatus("authenticated");
  }, []);

  const clearSession = React.useCallback(
    (redirect: boolean) => {
      clearStored();
      setHintCookie(false);
      setSession(null);
      setStatus("unauthenticated");
      if (redirect) {
        router.replace("/login?expired=1");
      }
    },
    [router]
  );

  const refresh = React.useCallback(async (): Promise<string | null> => {
    if (!refreshPromise.current) {
      refreshPromise.current = refreshSession()
        .then((response) => {
          if (!mounted.current) return response.accessToken;
          applySession(toStored(response));
          return response.accessToken;
        })
        .catch(() => {
          if (mounted.current) {
            clearSession(false);
          }
          return null;
        })
        .finally(() => {
          refreshPromise.current = null;
        });
    }
    return refreshPromise.current;
  }, [applySession, clearSession]);

  // Bootstrap: restore a warm session or exchange the httpOnly refresh cookie.
  React.useEffect(() => {
    mounted.current = true;
    lastActivity.current = Date.now();
    const stored = readStored();
    if (stored && stored.expiresAt > Date.now() + 10_000) {
      setSession(stored);
      setStatus("authenticated");
    } else if (document.cookie.split(";").some((cookie) => cookie.trim().startsWith(`${HINT_COOKIE}=`))) {
      void refresh();
    } else {
      setStatus("unauthenticated");
    }
    return () => {
      mounted.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    setAuthBridge({
      getToken: () => tokenRef.current,
      refresh,
      onSessionExpired: () => clearSession(true)
    });
    return () => setAuthBridge(null);
  }, [refresh, clearSession]);

  // Proactive access-token refresh two minutes before expiry.
  React.useEffect(() => {
    if (!session) return;
    const delay = Math.max(15_000, session.expiresAt - Date.now() - EXPIRY_WARNING_MS);
    const timer = window.setTimeout(() => {
      void refresh().then((token) => {
        if (!token) setSessionWarning("expiry");
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [session, refresh]);

  // Clock for the countdown and the idle-session watchdog.
  React.useEffect(() => {
    if (!session) return;
    const tick = window.setInterval(() => setNow(Date.now()), 15_000);
    const activity = () => {
      lastActivity.current = Date.now();
      setSessionWarning((current) => (current === "idle" ? null : current));
    };
    const events: Array<keyof WindowEventMap> = ["pointerdown", "keydown"];
    events.forEach((event) => window.addEventListener(event, activity, { passive: true }));
    document.addEventListener("visibilitychange", activity);
    return () => {
      window.clearInterval(tick);
      events.forEach((event) => window.removeEventListener(event, activity));
      document.removeEventListener("visibilitychange", activity);
    };
  }, [session]);

  React.useEffect(() => {
    if (!session) return;
    const idleFor = now - lastActivity.current;
    if (idleFor >= IDLE_LIMIT_MS) {
      clearSession(true);
      void logoutSession();
    } else if (idleFor >= IDLE_WARNING_MS) {
      setSessionWarning("idle");
    }
  }, [now, session, clearSession]);

  const login = React.useCallback(
    async (username: string, password: string): Promise<AuthUser> => {
      try {
        const response = await loginRequest(username, password);
        applySession(toStored(response));
        lastActivity.current = Date.now();
        setSessionWarning(null);
        return response.user;
      } catch (error) {
        if (error instanceof ApiClientError) throw error;
        throw new ApiClientError("Unable to reach the FinSAR API. Check that the backend is running.", 0);
      }
    },
    [applySession]
  );

  const logout = React.useCallback(async (): Promise<void> => {
    await logoutSession();
    clearSession(false);
    router.replace("/login");
  }, [clearSession, router]);

  const dismissWarning = React.useCallback(() => {
    lastActivity.current = Date.now();
    setSessionWarning(null);
  }, []);

  const hasRole = React.useCallback(
    (...roles: Role[]) => Boolean(session && roles.includes(session.user.role)),
    [session]
  );

  const value = React.useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      status,
      expiresAt: session?.expiresAt ?? null,
      expiresInSeconds: session ? Math.max(0, Math.round((session.expiresAt - now) / 1000)) : null,
      sessionWarning,
      login,
      logout,
      refresh,
      dismissWarning,
      hasRole
    }),
    [session, status, now, sessionWarning, login, logout, refresh, dismissWarning, hasRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}
