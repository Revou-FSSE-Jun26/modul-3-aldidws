"use client";

import { useCallback, useEffect, useRef, useState, startTransition } from "react";
import { AuthError, getMe } from "@/lib/auth";
import type { User } from "@/lib/types";

const USER_KEY = "user";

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

/** Read the session token from the `token` httpOnly cookie via document.cookie.
 *  httpOnly cookies are NOT visible to JS; this reads a non-httpOnly fallback
 *  or returns null if the cookie is httpOnly (as intended for security). The
 *  actual auth check is performed server-side; the client relies on the
 *  cached user stored in localStorage. */
function readTokenFromCookie(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const match = document.cookie.match(/(?:^|;\s*)token=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : null;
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
    } catch {
      // ignore storage errors
    }
    setUser(null);
    setToken(null);
    setStatus("unauthenticated");
    verifiedRef.current = false;
  }, []);

  // Step 1: read cookie token and cached user after hydration (client-only)
  useEffect(() => {
    // The token cookie is httpOnly so document.cookie won't expose it.
    // We detect auth state by presence of a cached user in localStorage,
    // which is written after a successful /me verification.
    const storedUser = readStoredUser();
    // Also try to read a non-httpOnly token cookie as a lightweight signal.
    const cookieToken = readTokenFromCookie();

    startTransition(() => {
      if (storedUser) {
        // Cached user present — treat as authenticated.
        // Only set a token if one is actually readable (non-httpOnly case or
        // local dev). With httpOnly cookies, cookieToken is null and we do NOT
        // store a sentinel so the verify step is skipped safely.
        setUser(storedUser);
        if (cookieToken) setToken(cookieToken);
        setStatus("authenticated");
      } else if (cookieToken) {
        // Cookie exists but no cached user — stay loading until verify completes
        setToken(cookieToken);
      } else {
        // No cookie, no cached user — definitively unauthenticated
        setStatus("unauthenticated");
      }
    });
  }, []);

  // Step 2: optionally verify token against the server (runs once per token)
  useEffect(() => {
    if (!verify || !token || verifiedRef.current) return;
    verifiedRef.current = true;

    let cancelled = false;
    // Use the cookie token if available, otherwise fall back to the sentinel
    const authToken = readTokenFromCookie() ?? token;
    getMe(authToken)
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
