"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import {
  LayoutDashboard,
  Package,
  Tag,
  ClipboardList,
  LogOut,
  ShoppingBag,
  UserRound,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard",            label: "Overview",   icon: LayoutDashboard, exact: true  },
  { href: "/dashboard/products",   label: "Products",   icon: Package,         exact: false },
  { href: "/dashboard/categories", label: "Categories", icon: Tag,             exact: false },
  { href: "/dashboard/orders",     label: "Orders",     icon: ClipboardList,   exact: false },
] as const;

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router   = useRouter();
  const { user, logout } = useAuth();

  const initial = user?.name?.trim().charAt(0).toUpperCase() ?? "A";

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  function isActive(href: string, exact: boolean) {
    return exact ? pathname === href : pathname.startsWith(href);
  }

  const currentLabel = NAV_ITEMS.find(({ href, exact }) => isActive(href, exact))?.label ?? "Dashboard";

  return (
    <div className="flex min-h-screen bg-slate-100">

      {/* ── Desktop sidebar ───────────────────────────────────── */}
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col overflow-y-auto bg-slate-800 lg:flex">

        {/* Brand */}
        <div className="border-b border-slate-700 px-5 py-5">
          <Link href="/dashboard" aria-label="Dashboard home">
            <span className="block text-xl font-bold tracking-tight text-white">
              REVO<span className="text-amber-400">.</span>
            </span>
            <span className="mt-0.5 block text-[9px] font-semibold text-slate-400">
              Otoshop
            </span>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex flex-1 flex-col px-3 py-4" aria-label="Dashboard navigation">
          <div className="flex flex-col gap-0.5">
            {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
              const active = isActive(href, exact);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors ${
                    active
                      ? "bg-amber-400 font-semibold text-slate-900"
                      : "font-medium text-slate-300 hover:bg-slate-700 hover:text-white"
                  }`}
                >
                  <Icon
                    size={16}
                    className={active ? "text-slate-900" : "text-slate-400"}
                    strokeWidth={1.75}
                    aria-hidden
                  />
                  {label}
                </Link>
              );
            })}
          </div>

          <div className="my-3 border-t border-slate-700" />

          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
          >
            <ShoppingBag size={16} className="text-slate-500" strokeWidth={1.75} aria-hidden />
            View store
          </Link>
        </nav>

        {/* User footer */}
        <div className="border-t border-slate-700 px-3 py-3">
          {user && (
            <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-slate-900">
                {initial}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-slate-200">
                  {user.name || user.email}
                </p>
                <span className="text-[10px] font-medium text-slate-400">Admin</span>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="rounded-md p-1.5 text-slate-500 transition-colors hover:bg-slate-700 hover:text-red-400"
              >
                <LogOut size={14} aria-hidden />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* ── Mobile / tablet top bar ───────────────────────────── */}
      <div className="fixed inset-x-0 top-0 z-40 flex h-13 items-center gap-3 bg-slate-800 px-4 lg:hidden">
        <Link href="/dashboard" aria-label="Dashboard home" className="shrink-0">
          <span className="block text-lg font-bold leading-none tracking-tight text-white">
            REVO<span className="text-amber-400">.</span>
          </span>
          <span className="block text-[8px] font-semibold text-slate-500">
            Otoshop
          </span>
        </Link>

        <span className="flex-1 truncate text-sm font-semibold text-slate-300">
          {currentLabel}
        </span>

        {user && (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[11px] font-bold text-slate-900">
            {initial}
          </div>
        )}
      </div>

      {/* ── Mobile bottom nav ─────────────────────────────────── */}
      <nav
        aria-label="Dashboard bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-14 items-center justify-around bg-slate-800 px-2 lg:hidden"
      >
        {NAV_ITEMS.map(({ href, label, icon: Icon, exact }) => {
          const active = isActive(href, exact);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-medium transition-colors ${
                active ? "text-amber-400" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Icon size={20} strokeWidth={1.75} aria-hidden />
              <span>{label}</span>
            </Link>
          );
        })}

        <Link
          href="/profile"
          aria-current={isActive("/profile", false) ? "page" : undefined}
          className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[10px] font-medium transition-colors ${
            isActive("/profile", false) ? "text-amber-400" : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <UserRound size={20} strokeWidth={1.75} aria-hidden />
          <span>Profile</span>
        </Link>
      </nav>

      {/* ── Main content ──────────────────────────────────────── */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="h-13 lg:hidden" aria-hidden />
        <main className="flex-1 px-4 py-6 pb-20 sm:px-6 lg:py-8 lg:pb-8">
          {children}
        </main>
      </div>

    </div>
  );
}
