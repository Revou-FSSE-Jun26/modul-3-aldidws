"use client";

import { useCallback, useEffect, useRef, useState, startTransition } from "react";
import { AuthError, getMe } from "@/lib/auth";
import type { User } from "@/lib/types";

const USER_KEY = "user";
const TOKEN_KEY = "token";

export type AuthStatus = "loading" | "authenticated" | "unauthenticated";

export interface AuthState {
  status: AuthStatus;
  user: User | null;
  token: string | null;
  isAdmin: boolean;
  logout: () => void;
}

const VALID_ROLES = new Set<string>(["admin", "customer"]);

function readStoredUser(): User | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "role" in parsed &&
      "email" in parsed &&
      typeof (parsed as Record<string, unknown>).role === "string" &&
      VALID_ROLES.has((parsed as Record<string, unknown>).role as string)
    ) {
      return parsed as User;
    }
    return null;
  } catch {
    return null;
  }
}

function readStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function useAuth(verify = false): AuthState {
  // Always start with the same values on server and client to avoid hydration mismatch.
  // Cookie / localStorage is only read in useEffect (client-only).
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const verifiedRef = useRef(false);

  const logout = useCallback(() => {
    // Clear httpOnly cookie server-side
    fetch('/api/auth/logout', { method: 'POST' }).catch(() => {
      // ignore network errors during logout
    });
    try {
      localStorage.removeItem(USER_KEY);
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      // ignore storage errors
    }
    setUser(null);
    setToken(null);
    setStatus("unauthenticated");
    verifiedRef.current = false;
  }, []);

  // Step 1: read localStorage token and cached user after hydration (client-only)
  useEffect(() => {
    const storedToken = readStoredToken();
    const storedUser = readStoredUser();

    startTransition(() => {
      if (storedToken) {
        setToken(storedToken);
        if (storedUser) {
          setUser(storedUser);
          setStatus("authenticated");
        }
        // token exists but no cached user — stay loading until verify completes
      } else if (storedUser) {
        // User cached but no token — stale data from old auth flow, clear it.
        try { localStorage.removeItem(USER_KEY); } catch { /* ignore */ }
        setStatus("unauthenticated");
      } else {
        // no token — definitively unauthenticated
        setStatus("unauthenticated");
      }
    });
  }, []);

  // Step 2: optionally verify token against the server (runs once per token)
  useEffect(() => {
    if (!verify || !token || verifiedRef.current) return;
    verifiedRef.current = true;

    let cancelled = false;
    getMe(token)
      .then((fresh) => {
        if (cancelled) return;
        setUser(fresh);
        try {
          localStorage.setItem(USER_KEY, JSON.stringify(fresh));
        } catch {
          // ignore
        }
        setStatus("authenticated");
      })
      .catch((err) => {
        if (cancelled) return;
        verifiedRef.current = false;
        if (err instanceof AuthError && err.status === 401) {
          logout();
        } else {
          // Network error etc — keep existing cached state
          setStatus(readStoredUser() ? "authenticated" : "unauthenticated");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [verify, token, logout]);

  return {
    status,
    user,
    token,
    isAdmin: user?.role === "admin",
    logout,
  };
}
