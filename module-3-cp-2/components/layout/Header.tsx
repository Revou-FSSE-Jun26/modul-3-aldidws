"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
  startTransition,
  type FormEvent,
} from "react";
import {
  Search,
  ShoppingCart,
  UserRound,
  ChevronDown,
  LogOut,
} from "lucide-react";

import { getCategories } from "@/lib/api";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";

type Category = Awaited<ReturnType<typeof getCategories>>[number];

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/about", label: "About Us" },
] as const;

function SearchParamsSync({
  onParams,
}: {
  onParams: (q: string) => void;
}) {
  const searchParams = useSearchParams();
  const q = searchParams.get("q") ?? "";
  useEffect(() => {
    onParams(q);
  }, [q, onParams]);
  return null;
}

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();

  const { totalItems } = useCart();
  const { status, logout, user, isAdmin: isAdminRaw } = useAuth();

  const [mounted, setMounted] = useState(false);
  useEffect(() => { startTransition(() => setMounted(true)); }, []);
  const isAdmin = mounted && isAdminRaw;
  const isAuthenticated = mounted && status === "authenticated";
  const cartCount = mounted ? totalItems : 0;

  const [searchQuery, setSearchQuery] = useState("");
  const [urlQuery, setUrlQuery] = useState("");
  const userTypedRef = useRef(false);

  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesOpen, setCategoriesOpen] = useState(false);
  const [categoriesError, setCategoriesError] = useState(false);

  // Ref for click-outside detection (#1)
  const categoryDropdownRef = useRef<HTMLDivElement>(null);
  const categoryMenuRef = useRef<HTMLDivElement>(null);

  // Load categories
  useEffect(() => {
    let cancelled = false;
    async function loadCategories() {
      try {
        const data = await getCategories({ revalidate: 300, tags: ['categories'] });
        if (!cancelled) {
          setCategories(data);
          setCategoriesError(false);
        }
      } catch (error) {
        console.error("Failed to load categories:", error);
        if (!cancelled) setCategoriesError(true);
      }
    }
    loadCategories();
    return () => { cancelled = true; };
  }, []);

  // Close dropdown on navigation
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCategoriesOpen(false);
  }, [pathname]);

  // #1 — Close dropdown when clicking outside both the trigger and the panel
  useEffect(() => {
    if (!categoriesOpen) return;
    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      const insideTrigger = categoryDropdownRef.current?.contains(target);
      const insidePanel = categoryMenuRef.current?.contains(target);
      if (!insideTrigger && !insidePanel) {
        setCategoriesOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [categoriesOpen]);

  // #5 — Close dropdown on Escape key
  useEffect(() => {
    if (!categoriesOpen) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setCategoriesOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [categoriesOpen]);

  // Seed the search field from the URL "q" without marking it as user input,
  // so deep-links / our own debounced navigation never trigger a nav loop.
  const handleUrlQuery = useCallback((q: string) => {
    setUrlQuery(q);
    setSearchQuery((current) => (current === q ? current : q));
  }, []);

  // #R8 — Debounced live search. While the user types, update the /products
  // "q" param ~300ms after the last keystroke, without a submit. Guards:
  //  - only navigate on user-driven changes (userTypedRef), never on seeding;
  //  - skip when the debounced value already equals the current URL "q".
  useEffect(() => {
    if (!userTypedRef.current) return;

    const query = searchQuery.trim();
    const timer = setTimeout(() => {
      if (query === urlQuery.trim()) return;

      if (!query) {
        router.replace("/products");
        return;
      }
      router.replace(`/products?q=${encodeURIComponent(query)}`);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, urlQuery, router]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      router.push("/products");
      return;
    }
    router.push(`/products?q=${encodeURIComponent(query)}`);
  }

  // #3 — Logout with redirect
  function handleLogout() {
    logout();
    router.replace("/login");
  }

  function getCategoryHref(categoryName: string) {
    return `/products?category=${encodeURIComponent(categoryName)}`;
  }

  function isActiveRoute(href: string) {
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  }

  function linkClass(href: string) {
    const active = isActiveRoute(href);
    return `whitespace-nowrap text-sm font-medium transition-colors ${
      active ? "text-blue-700" : "text-slate-600 hover:text-blue-700"
    }`;
  }

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white text-slate-800 shadow-sm relative">
      {/* Sync search query from URL params without blocking the header render */}
      <Suspense fallback={null}>
        <SearchParamsSync onParams={handleUrlQuery} />
      </Suspense>

      <div className="mx-auto max-w-7xl px-4 sm:px-6">

        {/* Main row */}
        <div className="flex min-h-[76px] items-center gap-3 lg:gap-4">

          {/* Brand */}
          <Link href="/" aria-label="Revo Otoshop Home" className="shrink-0">
            <span className="block text-2xl font-bold tracking-tight">
              REVO<span className="text-blue-500">.</span>
            </span>
            <span className="mt-0.5 block text-[10px] font-semibold text-slate-400">
              Otoshop
            </span>
          </Link>

          {/* Category mega-menu trigger — ref attached for click-outside (#1) */}
          <div
            ref={categoryDropdownRef}
            className="relative hidden shrink-0 sm:block"
          >
            <button
              type="button"
              onClick={() => setCategoriesOpen((open) => !open)}
              aria-expanded={categoriesOpen}
              aria-haspopup="true"
              aria-controls="header-category-menu"
              className="flex items-center gap-2 rounded-lg bg-blue-700 px-3 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 sm:px-4"
            >
              Categories
              <ChevronDown
                size={16}
                className={`transition-transform ${categoriesOpen ? "rotate-180" : ""}`}
              />
            </button>
          </div>

          {/* Search */}
          <form
            onSubmit={handleSearch}
            role="search"
            className="flex min-w-0 flex-1 items-center overflow-hidden rounded-lg border border-slate-300 bg-slate-50 transition-colors focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100"
          >
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                userTypedRef.current = true;
                setSearchQuery(e.target.value);
              }}
              placeholder="Search"
              aria-label="Search products"
              className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400 sm:px-4"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex w-11 shrink-0 self-stretch items-center justify-center bg-amber-400 text-slate-900 transition-colors hover:bg-amber-500 sm:w-12"
            >
              <Search size={19} />
            </button>
          </form>

          {/* Desktop nav */}
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-4 lg:flex xl:gap-5"
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActiveRoute(link.href) ? "page" : undefined}
                className={linkClass(link.href)}
              >
                {link.label}
              </Link>
            ))}
            {isAuthenticated && (
              <Link
                href="/orders"
                aria-current={isActiveRoute("/orders") ? "page" : undefined}
                className={linkClass("/orders")}
              >
                Orders
              </Link>
            )}
          </nav>

          {/* Account (desktop) */}
          <div className="hidden shrink-0 sm:block">
            {isAuthenticated ? (
              <div className="flex items-center gap-3">
                {isAdmin && (
                  <Link
                    href="/dashboard"
                    className={`whitespace-nowrap text-sm font-semibold transition-colors ${
                      isActiveRoute("/dashboard")
                        ? "text-blue-700"
                        : "text-slate-600 hover:text-blue-700"
                    }`}
                  >
                    Dashboard
                  </Link>
                )}
                <Link
                  href="/profile"
                  aria-label="My account"
                  className="flex items-center gap-2 text-sm font-medium text-slate-700 transition-colors hover:text-blue-700"
                >
                  <UserRound size={19} />
                  <span className="max-w-24 truncate">
                    {user?.name || user?.email || "My Account"}
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-500"
                >
                  <LogOut size={16} aria-hidden />
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="flex items-center gap-2 whitespace-nowrap text-sm font-semibold text-slate-700 transition-colors hover:text-blue-700"
              >
                <UserRound size={19} />
                <span>Login / Register</span>
              </Link>
            )}
          </div>

          {/* Cart (desktop only) — hidden for admin, hidden on mobile (mobile nav has its own cart link) */}
          {!isAdmin && (
            <Link
              href="/cart"
              aria-label={`Shopping cart, ${cartCount} item${cartCount !== 1 ? "s" : ""}`}
              className="relative hidden shrink-0 items-center justify-center rounded-lg border border-slate-200 p-3 text-slate-700 transition-colors hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700 sm:flex"
            >
              <ShoppingCart size={21} />
              {cartCount > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-700 px-1 text-xs font-semibold text-white"
                >
                  {cartCount}
                </span>
              )}
            </Link>
          )}
        </div>

        {/* Desktop nav secondary row (sm only, not lg — lg uses inline nav above) */}
        <nav
          aria-label="Tablet navigation"
          className="hidden items-center gap-5 overflow-x-auto border-t border-slate-100 py-3 sm:flex lg:hidden"
        >
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActiveRoute(link.href) ? "page" : undefined}
              className={linkClass(link.href)}
            >
              {link.label}
            </Link>
          ))}

          {isAuthenticated ? (
            <>
              <Link href="/profile" className={linkClass("/profile")}>
                My Account
              </Link>
              <Link href="/orders" className={linkClass("/orders")}>
                Orders
              </Link>
              {isAdmin && (
                <Link href="/dashboard" className={linkClass("/dashboard")}>
                  Dashboard
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="text-sm font-medium text-slate-500 transition-colors hover:text-slate-900"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link href="/login" className={linkClass("/login")}>
              Login / Register
            </Link>
          )}
        </nav>

      </div>

      {/* ── Mega menu — full-width, absolutely below header, sm+ only ── */}
      {categoriesOpen && (
        <div
          ref={categoryMenuRef}
          id="header-category-menu"
          role="menu"
          className="absolute left-0 right-0 top-full z-50 hidden border-t border-slate-200 bg-white shadow-2xl sm:block"
        >
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
            {categoriesError ? (
              <p className="text-sm text-red-600" role="alert">
                Unable to load categories. Please try again later.
              </p>
            ) : categories.length === 0 ? (
              /* Skeleton */
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5">
                {[...Array(10)].map((_, i) => (
                  <div key={i} className="h-9 animate-pulse rounded-lg bg-slate-100" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    href={getCategoryHref(category.name)}
                    role="menuitem"
                    className="flex items-center rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            )}

            {/* Footer */}
            <div className="mt-4 border-t border-slate-100 pt-4">
              <Link
                href="/categories"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 transition-colors hover:text-blue-800"
              >
                View all categories →
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
