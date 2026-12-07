"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import type { User as UserProfile } from "@/lib/types";
import {
  LayoutDashboard, Package, Tag, ClipboardList,
  ArrowRight, LogOut, ShoppingBag, ShoppingCart, UserRound,
} from "lucide-react";

export default function ProfilePage() {
  const { status, user, logout, isAdmin: isAdminRaw } = useAuth(true);
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [status, router]);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  if (status === "loading" || status === "unauthenticated" || !user) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-4xl animate-pulse space-y-4">
          <div className="h-8 w-48 rounded-lg bg-slate-200" />
          <div className="h-4 w-72 max-w-full rounded-lg bg-slate-200" />
          <div className="mt-8 grid gap-6 lg:grid-cols-[260px_1fr]">
            <div className="h-56 rounded-2xl bg-slate-200" />
            <div className="h-72 rounded-2xl bg-slate-200" />
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = isAdminRaw;
  const initial = user.name?.trim().charAt(0).toUpperCase() || "U";

  /* ── Shared user card ── */
  function UserCard({ user, role }: { user: UserProfile; role: "admin" | "customer" }) {
    return (
      <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* Top band */}
        <div className="bg-[#17365d] px-5 py-6">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-lg font-semibold text-white">
            {initial}
          </div>
          <h2 className="mt-3 break-words text-sm font-semibold text-white">{user.name}</h2>
          <p className="mt-0.5 break-all text-xs text-blue-200">{user.email}</p>
          {role === "admin" && (
            <span className="mt-2 inline-block rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-blue-100">
              Admin
            </span>
          )}
        </div>

        {/* Nav */}
        <nav className="flex flex-col gap-0.5 p-3" aria-label="Account menu">
          <Link
            href="/profile"
            aria-current="page"
            className="flex items-center gap-2.5 rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700"
          >
            <UserRound size={16} className="text-blue-500" strokeWidth={1.75} aria-hidden />
            My Profile
          </Link>
          {role === "admin" && (
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <LayoutDashboard size={16} className="text-slate-400" strokeWidth={1.75} aria-hidden />
              Overview
            </Link>
          )}
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center gap-2.5 rounded-xl px-4 py-2.5 text-sm font-medium text-red-500 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <LogOut size={16} className="shrink-0" strokeWidth={1.75} aria-hidden />
            Sign out
          </button>
        </nav>
      </aside>
    );
  }

  /* ── Admin profile ── */
  if (isAdmin) {
    return (
      <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
        <div className="mx-auto max-w-4xl">

          <div className="mb-8">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900">My Account</h1>
            <p className="mt-1.5 text-sm text-slate-500">Manage your store from the dashboard.</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
            <UserCard user={user} role="admin" />

            <div className="flex flex-col gap-5">
              {/* Account info */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">Account information</h2>
                <p className="mt-0.5 text-xs text-slate-500">Your Revo Otoshop admin account details.</p>
                <dl className="mt-5 divide-y divide-slate-100">
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-sm text-slate-500">Full name</dt>
                    <dd className="text-sm font-semibold text-slate-800">{user.name || "—"}</dd>
                  </div>
                  <div className="flex items-start justify-between gap-4 py-3">
                    <dt className="text-sm text-slate-500">Email</dt>
                    <dd className="break-all text-right text-sm font-semibold text-slate-800">{user.email || "—"}</dd>
                  </div>
                  <div className="flex items-center justify-between py-3">
                    <dt className="text-sm text-slate-500">Role</dt>
                    <dd>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                        Administrator
                      </span>
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Quick access */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">Quick access</h2>
                <p className="mt-0.5 text-xs text-slate-500">Go straight to any part of the dashboard.</p>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {[
                    { href: "/dashboard/products",   icon: Package,         label: "Products",   desc: "Manage product catalog" },
                    { href: "/dashboard/categories", icon: Tag,             label: "Categories", desc: "Manage product categories" },
                    { href: "/dashboard/orders",     icon: ClipboardList,   label: "Orders",     desc: "View and manage orders" },
                    { href: "/dashboard",            icon: LayoutDashboard, label: "Overview",   desc: "Store statistics" },
                  ].map(({ href, icon: Icon, label, desc }) => (
                    <Link
                      key={href}
                      href={href}
                      className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 transition-colors group-hover:bg-blue-100">
                        <Icon size={16} className="text-slate-500 group-hover:text-blue-600" strokeWidth={1.75} aria-hidden />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-800 group-hover:text-blue-700">{label}</p>
                        <p className="text-xs text-slate-500">{desc}</p>
                      </div>
                      <ArrowRight size={16} className="ml-auto shrink-0 text-slate-300 group-hover:text-blue-500" strokeWidth={1.75} aria-hidden />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ── Regular user profile ── */
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-4xl">

        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">My Profile</h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Manage your account and shop for car parts.
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[260px_1fr]">
          <UserCard user={user} role="customer" />

          <div className="flex flex-col gap-5">
            {/* Account info */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Account information</h2>
              <p className="mt-0.5 text-xs text-slate-500">Basic information for your Revo Otoshop account.</p>
              <dl className="mt-5 divide-y divide-slate-100">
                <div className="flex items-center justify-between py-3">
                  <dt className="text-sm text-slate-500">Full name</dt>
                  <dd className="text-sm font-semibold text-slate-800">{user.name || "—"}</dd>
                </div>
                <div className="flex items-start justify-between gap-4 py-3">
                  <dt className="text-sm text-slate-500">Email</dt>
                  <dd className="break-all text-right text-sm font-semibold text-slate-800">{user.email || "—"}</dd>
                </div>
              </dl>
            </div>

            {/* Quick actions */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold text-slate-900">Quick actions</h2>
              <p className="mt-0.5 text-xs text-slate-500">Browse the store and check out.</p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Link
                  href="/products"
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 transition-colors group-hover:bg-blue-100">
                    <ShoppingBag size={16} className="text-slate-500 group-hover:text-blue-600" strokeWidth={1.75} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 group-hover:text-blue-700">Browse products</p>
                    <p className="text-xs text-slate-500">Find car parts and accessories</p>
                  </div>
                  <ArrowRight size={16} className="ml-auto shrink-0 text-slate-300 group-hover:text-blue-500" strokeWidth={1.75} aria-hidden />
                </Link>
                <Link
                  href="/cart"
                  className="group flex items-center gap-3 rounded-xl border border-slate-200 p-4 transition-colors hover:border-blue-200 hover:bg-blue-50/40"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 transition-colors group-hover:bg-blue-100">
                    <ShoppingCart size={16} className="text-slate-500 group-hover:text-blue-600" strokeWidth={1.75} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 group-hover:text-blue-700">Shopping cart</p>
                    <p className="text-xs text-slate-500">Review items before checkout</p>
                  </div>
                  <ArrowRight size={16} className="ml-auto shrink-0 text-slate-300 group-hover:text-blue-500" strokeWidth={1.75} aria-hidden />
                </Link>
              </div>
            </div>

            {/* CTA */}
            <div className="flex flex-col items-start gap-3 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900">Need help finding parts?</p>
                <p className="mt-0.5 text-xs text-slate-500">Use the vehicle selector to filter compatible parts.</p>
              </div>
              <Link
                href="/products"
                className="shrink-0 rounded-xl bg-[#17365d] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1e4a7a] active:bg-[#122a4a]"
              >
                Explore store
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
