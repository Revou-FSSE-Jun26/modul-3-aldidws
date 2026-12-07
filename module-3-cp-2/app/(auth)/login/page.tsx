"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import PasswordInput from "@/components/ui/PasswordInput";
import { AuthError } from "@/lib/auth";
import type { AuthResponse } from "@/lib/types";
import { useAuth } from "@/hooks/useAuth";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm placeholder:text-slate-400 outline-none transition-colors focus:border-[#17365d] focus:bg-white focus:ring-2 focus:ring-[#17365d]/10";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("redirect");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const { status } = useAuth();

  useEffect(() => {
    if (status === "authenticated") {
      router.replace("/");
    }
  }, [status, router]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!email.trim()) { setError('Email is required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError('Enter a valid email.'); return; }
    if (!password) { setError('Password is required.'); return; }
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { message?: string } | null;
        throw new AuthError(data?.message ?? `Request failed with status ${res.status}.`, res.status);
      }
      const result = (await res.json()) as AuthResponse;
      // Token is stored in an httpOnly cookie by the route handler (not JS-readable).
      // Cache the user object in localStorage so useAuth can hydrate immediately.
      localStorage.setItem("user", JSON.stringify(result.user));
      // Also store token in localStorage so client-side API calls (orders, checkout) can send the bearer token.
      localStorage.setItem("token", result.token);
      const safeRedirect = redirectTo?.startsWith("/") ? redirectTo : null;
      router.push(safeRedirect ?? (result.user.role === "admin" ? "/dashboard" : "/"));
    } catch (err) {
      setError(
        err instanceof AuthError ? err.message : "An unexpected error occurred.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Sign in
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Sign in to your account to continue shopping.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-sm font-semibold text-slate-700">
            Email address
          </label>
          <input
            id="email"
            type="email"
            placeholder="name@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className={inputClass}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="password" className="text-sm font-semibold text-slate-700">
            Password
          </label>
          <PasswordInput
            id="password"
            placeholder="Your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm placeholder:text-slate-400 outline-none transition-colors focus:border-[#17365d] focus:bg-white focus:ring-2 focus:ring-[#17365d]/10"
          />
        </div>

        {error && (
          <div
            role="alert"
            aria-live="polite"
            className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-600"
          >
            <span className="mt-0.5 shrink-0">⚠</span>
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-1 w-full rounded-xl bg-[#17365d] py-3 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1e4a7a] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Signing in…" : "Sign In"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-[#17365d] hover:underline"
        >
          Create one
        </Link>
      </p>
    </div>
  );
}
