"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LayoutGrid, LayoutDashboard, ShoppingCart, UserRound, ClipboardList, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { useEffect, useRef, useState, startTransition } from "react";
import { getCategories } from "@/lib/api";

type Category = Awaited<ReturnType<typeof getCategories>>[number];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { totalItems } = useCart();
  const { status, isAdmin: isAdminRaw } = useAuth(true);

  const [mounted, setMounted] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(false);

  const sheetRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const touchStartY = useRef(0);

  // Close sheet on route change
  useEffect(() => {
    setSheetOpen(false);
  }, [pathname]);

  useEffect(() => { startTransition(() => setMounted(true)); }, []);

  // Load categories lazily on first open
  useEffect(() => {
    if (!sheetOpen || categories.length > 0) return;
    setCategoriesLoading(true);
    getCategories()
      .then(setCategories)
      .catch(() => {})
      .finally(() => setCategoriesLoading(false));
  }, [sheetOpen, categories.length]);

  // Lock body scroll when sheet is open
  useEffect(() => {
    document.body.style.overflow = sheetOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [sheetOpen]);

  // Focus close button on open; close on Escape
  useEffect(() => {
    if (!sheetOpen) return;
    closeButtonRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSheetOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [sheetOpen]);

  const isAdmin = mounted && isAdminRaw;
  const isAuthenticated = mounted && status === "authenticated";
  const cartCount = mounted ? totalItems : 0;

  function isActive(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  function itemClass(active: boolean) {
    return `group relative flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[10px] font-medium transition-[color,transform] duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17365d]/30 rounded-lg ${
      active ? "text-[#17365d]" : "text-slate-500"
    }`;
  }

  function activeIndicator(visible: boolean) {
    return `absolute top-0 h-[3px] w-8 rounded-full transition-opacity ${visible ? "bg-[#f2d21b] opacity-100" : "opacity-0"}`;
  }

  function getCategoryHref(categoryName: string) {
    return `/products?category=${encodeURIComponent(categoryName)}`;
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartY.current = e.touches[0].clientY;
  }
  function onTouchEnd(e: React.TouchEvent) {
    const delta = e.changedTouches[0].clientY - touchStartY.current;
    if (delta > 60) setSheetOpen(false);
  }

  const iconSize = 22;

  return (
    <>
      {/* ── Bottom nav bar — phones only (< md) ───────────────── */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed bottom-0 left-0 right-0 z-50 flex h-[calc(4rem+env(safe-area-inset-bottom))] items-stretch border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-sm md:hidden"
      >
        <Link href="/" className={itemClass(isActive("/"))}>
          <span aria-hidden="true" className={activeIndicator(isActive("/"))} />
          <Home size={iconSize} strokeWidth={1.5} />
          <span>Home</span>
        </Link>

        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className={itemClass(sheetOpen || isActive("/categories"))}
          aria-label="Open categories"
          aria-expanded={sheetOpen}
        >
          <span aria-hidden="true" className={activeIndicator(sheetOpen || isActive("/categories"))} />
          <LayoutGrid size={iconSize} strokeWidth={1.5} />
          <span>Categories</span>
        </button>

        {isAdmin ? (
          <Link href="/dashboard" className={itemClass(isActive("/dashboard"))}>
            <span aria-hidden="true" className={activeIndicator(isActive("/dashboard"))} />
            <LayoutDashboard size={iconSize} strokeWidth={1.5} />
            <span>Dashboard</span>
          </Link>
        ) : (
          <Link href="/cart" aria-label={`Cart, ${cartCount} items`} className={itemClass(isActive("/cart"))}>
            <span aria-hidden="true" className={activeIndicator(isActive("/cart"))} />
            <span className="relative">
              <ShoppingCart size={iconSize} strokeWidth={1.5} />
              {cartCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f2d21b] px-1 text-[9px] font-bold tabular-nums text-slate-900"
                >
                  {cartCount}
                </span>
              )}
            </span>
            <span>Cart</span>
          </Link>
        )}

        {/* Orders — only shown when authenticated */}
        {isAuthenticated && !isAdmin && (
          <Link href="/orders" className={itemClass(isActive("/orders"))}>
            <span aria-hidden="true" className={activeIndicator(isActive("/orders"))} />
            <ClipboardList size={iconSize} strokeWidth={1.5} />
            <span>Orders</span>
          </Link>
        )}

        {isAuthenticated ? (
          <Link href="/profile" className={itemClass(isActive("/profile"))}>
            <span aria-hidden="true" className={activeIndicator(isActive("/profile"))} />
            <UserRound size={iconSize} strokeWidth={1.5} />
            <span>Account</span>
          </Link>
        ) : (
          <Link href="/login" className={itemClass(isActive("/login"))}>
            <span aria-hidden="true" className={activeIndicator(isActive("/login"))} />
            <UserRound size={iconSize} strokeWidth={1.5} />
            <span>Login</span>
          </Link>
        )}
      </nav>

      {/* ── Backdrop ───────────────────────────────────────────── */}
      <div
        aria-hidden="true"
        onClick={() => setSheetOpen(false)}
        className={`fixed inset-0 z-[60] bg-slate-900/40 transition-opacity duration-300 md:hidden ${
          sheetOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* ── Category bottom sheet ──────────────────────────────── */}
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label="Categories"
        aria-hidden={!sheetOpen}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        className={`fixed bottom-0 left-0 right-0 z-[70] flex max-h-[75vh] flex-col rounded-t-2xl border-t border-slate-200 bg-white shadow-2xl transition-transform duration-300 ease-in-out md:hidden ${
          sheetOpen ? "translate-y-0" : "translate-y-full pointer-events-none"
        }`}
      >
        {/* Drag handle */}
        <div className="flex justify-center pb-1 pt-3">
          <div className="h-1 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 pb-3 pt-1">
          <h2 className="text-sm font-semibold text-slate-900">Categories</h2>
          <button
            type="button"
            ref={closeButtonRef}
            onClick={() => setSheetOpen(false)}
            aria-label="Close categories"
            className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17365d]/30"
          >
            <X size={18} />
          </button>
        </div>

        {/* Category grid */}
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          {categoriesLoading ? (
            <div className="grid grid-cols-2 gap-2">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">No categories found.</p>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={getCategoryHref(cat.name)}
                  className="flex min-h-12 items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2.5 text-left transition-colors hover:border-slate-400 active:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17365d]/30"
                >
                  {cat.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cat.imageUrl}
                      alt=""
                      loading="lazy"
                      className="h-9 w-9 shrink-0 rounded-md object-cover"
                    />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-50 text-slate-400">
                      <LayoutGrid size={16} strokeWidth={1.5} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-slate-700">{cat.name}</span>
                    {cat.description && (
                      <span className="mt-0.5 block truncate text-[10px] text-slate-400">
                        {cat.description}
                      </span>
                    )}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Footer link */}
        <div className="border-t border-slate-100 px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Link
            href="/categories"
            className="flex w-full items-center justify-center gap-1 rounded-lg py-2 text-xs font-medium text-[#17365d] transition-colors hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#17365d]/30"
          >
            View all categories
            <svg className="h-3.5 w-3.5" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M4 10h12m0 0-4-4m4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </div>
      </div>
    </>
  );
}
