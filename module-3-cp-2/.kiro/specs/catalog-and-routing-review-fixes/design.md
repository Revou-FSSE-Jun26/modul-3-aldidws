# Catalog and Routing Review Fixes — Bugfix Design

## Overview

A code review of the Next.js (app router) + Flask e-commerce app in `module-3-cp-2/` flagged seven
distinct defects (R3, R6, R8, A1, A7, A10, F8) spanning the product catalog, the product card,
live search, the auth route structure, per-route tab titles, server-side filtering, and the
authentication guards. This design formalizes each defect as a bug condition, hypothesizes the root
cause from the actual code, and plans a targeted, minimal fix plus a validation strategy that proves
the fix without regressing the surrounding behavior listed in the requirements (section 3.x).

The seven bugs are independent in scope but two of them (A1 and F8) are tightly coupled: A1 moves the
auth pages to `/login` and `/register`, and F8 makes every protected-page redirect point at `/login`.
They are designed together so the full set of `/auth/login` and `/auth/register` references is updated
exactly once and no reference is left dangling.

### Mandatory pre-implementation step (per `module-3-cp-2/AGENTS.md`)

`AGENTS.md` warns that this Next.js build may differ from training data and instructs reading the
bundled guides under `module-3-cp-2/node_modules/next/dist/docs/` before writing any routing,
metadata, or layout code. This design was written **after** verifying the relevant guides, and the
implementer MUST re-read them before coding rather than relying on memory. The specific guides that
govern this work are:

- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`
  — confirms the `metadata` object / `generateMetadata` export and the API surface.
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`
  — confirms `layout.js`/`layout.tsx` conventions and the `children` prop.
- `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/page.md`
  — confirms `page.js` conventions and the `PageProps` helper.
- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/navigation.md`,
  `.../use-router.md`, `.../redirect.md` — confirm `useRouter`, `redirect()` behavior for the route moves.

**Verified facts already extracted from those docs and used in this design:**

1. The `metadata` object and `generateMetadata` function are **only supported in Server Components**
   (stated verbatim as a "Good to know" note and in the "Why `generateMetadata` is Server Component
   only" section of `generate-metadata.md`). This is the hard constraint behind the A7 approach.
2. Metadata can be added to both `layout.js` and `page.js` files.
3. A client page that needs features like `useState`/`useEffect` should stay a Client Component and
   get its metadata from a sibling **server** `layout.tsx` (the doc's recommended split).
4. This codebase uses the generated typed helpers `PageProps<"/route">` and `LayoutProps<"/route">`
   (seen in `app/products/page.tsx`, `app/dashboard/layout.tsx`, `app/auth/layout.tsx`). New layouts
   SHOULD use `LayoutProps<"/route">` to stay consistent and type-safe.

## Glossary

- **Bug_Condition (C)**: The predicate over an input that identifies when a given defect manifests.
  Each of the seven findings has its own `isBugCondition` (defined per-bug in the Bug Details section).
- **Property (P)**: The desired behavior for inputs where C holds — i.e. the corrected behavior.
- **Preservation**: Existing behavior for inputs where C does NOT hold, which the fix must leave
  byte-for-byte equivalent (requirements 3.1–3.8).
- **F / F'**: The original (unfixed) and fixed versions of the affected function/component.
- **ProductGrid**: A new `components/ui/ProductGrid.tsx` that accepts `products: Product[]` and renders
  one `<ProductCard />` per product (R3).
- **ProductCard**: `components/ui/ProductCard.tsx` — the per-product card; owns quantity state and the
  add-to-cart action (R6).
- **Header search**: The `<form role="search">` in `components/layout/Header.tsx`; today it only acts
  on submit (R8).
- **SearchBar**: `components/ui/SearchBar.tsx` — an orphaned, never-imported search form component (R8).
- **Auth routes**: The login/register pages, currently at `/auth/login` and `/auth/register`; target is
  `/login` and `/register` (A1), with the shared visual shell in `app/auth/layout.tsx`.
- **getProducts**: `lib/api.ts` fetcher that currently hits `/products` with no query params (A10).
- **Protected pages**: `/cart`, `/checkout`, `/orders`, `/orders/[order_id]`, `/profile`, `/dashboard/*`
  — pages that redirect unauthenticated users (F8).

---

## Bug Details

### R3 — Catalog does not compose a ProductGrid

#### Bug Condition

`app/products/page.tsx` renders `<HeroSlider />` and then builds category-grouped horizontal rows
directly from `<ProductCard />`; there is no `ProductGrid` component (`components/ui/ProductGrid.tsx`
does not exist). The hero also appears on `/products`, which should be home-only.

**Formal Specification:**
```
FUNCTION isBugCondition(route)
  INPUT: route (the rendered /products page)
  OUTPUT: boolean

  RETURN route == "/products"
         AND ( NOT exists(component "ProductGrid")
               OR heroSliderRenderedOn(route) == true )
END FUNCTION
```

#### Examples

- Open `/products`: a `<HeroSlider />` renders at the top (should be home-only) — **defect**.
- Grep for `ProductGrid`: no component or import exists — **defect**.
- Open `/` (home): hero renders — **correct, must be preserved** (3.1).

### R6 — Quantity counter missing and cart action hidden on mobile

#### Bug Condition

In `ProductCard.tsx`, `quantity` is `useState(1)` and is never changed — there are no +/- controls, so
every add passes exactly 1. The add-to-cart block is wrapped in `className="mt-3 hidden md:block"`, so it
is invisible below the `md` breakpoint.

**Formal Specification:**
```
FUNCTION isBugCondition(cardRender)
  INPUT: cardRender (a ProductCard render + user intent to add N units)
  OUTPUT: boolean

  RETURN ( NOT hasQuantityControls(cardRender)        // no +/- buttons
           AND intendedQuantity > 1 )
         OR ( viewportWidth < mdBreakpoint             // "hidden md:block"
              AND NOT addToCartVisible(cardRender) )
END FUNCTION
```

#### Examples

- Desktop, user wants 3 units: clicks Add to Cart → cart receives 1 — **defect**.
- Mobile (< `md`): add-to-cart block absent entirely → cannot add — **defect**.
- Out-of-stock product: Add disabled / "out of stock" toast — **correct, must be preserved** (3.2).

### R8 — Search does not filter live

#### Bug Condition

The Header search only navigates on submit (`handleSearch` → `router.push("/products?q=...")`). Typing
does nothing live. `components/ui/SearchBar.tsx` is never imported anywhere (orphaned).

**Formal Specification:**
```
FUNCTION isBugCondition(typingEvent)
  INPUT: typingEvent (user typing into the header search field)
  OUTPUT: boolean

  RETURN userIsTyping(typingEvent)
         AND NOT formSubmitted(typingEvent)
         AND productListDidNotUpdate(afterDebounce ~300ms)
END FUNCTION
```

#### Examples

- Type "engine" without pressing Enter: nothing happens until submit — **defect**.
- `SearchBar.tsx` present but unused — **defect** (dead code).
- Press Enter on a query: navigates to `/products?q=...` — **correct, must be preserved** (3.3).
- Submit an empty query: clears to `/products` — **correct, must be preserved** (3.3).

### A1 — Auth routes not at the required paths

#### Bug Condition

The pages live at `app/auth/login/page.tsx` and `app/auth/register/page.tsx`, so `/login` and
`/register` 404. In addition, a leftover `app/admin/dashboard/page.tsx` (a `redirect("/dashboard")`
stub) is unused.

**Formal Specification:**
```
FUNCTION isBugCondition(path)
  INPUT: path (a requested URL)
  OUTPUT: boolean

  RETURN ( path IN ["/login", "/register"] AND resolvesTo404(path) )
         OR ( path == "/admin/dashboard" AND routeExists(path) )  // should be removed
END FUNCTION
```

#### Examples

- GET `/login` → 404 (page is at `/auth/login`) — **defect**.
- GET `/register` → 404 — **defect**.
- `app/admin/dashboard` still built — **defect** (dead route, 1.8/2.8).

#### Complete reference inventory (every `/auth/login` and `/auth/register` in source)

This inventory was produced by grepping the source directories (`app`, `components`, `hooks`, `lib`,
`context`, `e2e`) — excluding build artifacts (`.next`, `.agents`, `tsconfig.tsbuildinfo`). Every entry
below MUST be updated so none is missed.

**Page files to move (the route change itself):**

| Current path | New path |
| --- | --- |
| `app/auth/login/page.tsx` | `app/login/page.tsx` |
| `app/auth/register/page.tsx` | `app/register/page.tsx` |

**In-app `Link href` references to `/auth/login` or `/auth/register`:**

| File | Location | Current | New |
| --- | --- | --- | --- |
| `components/ui/ProductCard.tsx` | `<Link href>` "Login to buy" (~L150) | `/auth/login` | `/login` |
| `components/layout/Header.tsx` | desktop account `<Link href>` (~L258) | `/auth/login` | `/login` |
| `components/layout/Header.tsx` | tablet nav `<Link href>` + `linkClass("/auth/login")` + `isActiveRoute` (~L322) | `/auth/login` | `/login` |
| `components/layout/MobileBottomNav.tsx` | `<Link href>` + `isActive("/auth/login")` (~L135) | `/auth/login` | `/login` |
| `components/layout/Footer.tsx` | `<Link href="/login">` (~L77) | already `/login` | **no change** (confirms target) |
| `app/auth/login/page.tsx` → `app/login/page.tsx` | "Create one" `<Link href>` (~L117) | `/auth/register` | `/register` |
| `app/auth/register/page.tsx` → `app/register/page.tsx` | "Already have an account" `<Link href>` (~L172) | `/auth/login` | `/login` |

**`router.replace` / `router.push` redirect references (these are also the F8 targets):**

| File | Location | Current | New |
| --- | --- | --- | --- |
| `components/AdminGuard.tsx` | unauthenticated `router.replace` (~L18) | `/auth/login` | `/login` |
| `components/layout/Header.tsx` | `handleLogout` `router.replace` (~L120) | `/auth/login` | `/login` |
| `components/layout/MobileBottomNav.tsx` | `handleLogout` `router.replace` (~L54) | `/auth/login` | `/login` |
| `components/layout/DashboardShell.tsx` | `handleLogout` `router.replace` (~L33) | `/auth/login` | `/login` |
| `app/profile/page.tsx` | guard `router.replace` (~L15) + `handleLogout` `router.replace` (~L21) | `/auth/login` | `/login` |
| `app/orders/page.tsx` | guard `router.replace` (~L20) | `/auth/login` | `/login` |
| `app/orders/[order_id]/page.tsx` | guard `router.replace` (~L23) | `/auth/login` | `/login` |
| `app/cart/page.tsx` | `handleCheckout` `router.push(/auth/login?redirect=...)` (~L18) | `/auth/login` | `/login` (preserve `?redirect`) |
| `app/checkout/page.tsx` | guard `router.push` (~L125) + submit `router.push` (~L161) | `/auth/login` | `/login` (preserve `?redirect`) |

**E2E specs that hard-code the old paths (MUST be updated with the route move, else they break):**

| File | Location | Current | New |
| --- | --- | --- | --- |
| `e2e/auth.spec.ts` | `page.goto('/auth/login')` (×2), `page.goto('/auth/register')` | `/auth/login`, `/auth/register` | `/login`, `/register` |
| `e2e/auth.spec.ts` | redirect assertions `toHaveURL(/\/auth\/login/)` (cart, checkout, orders) | `/\/auth\/login/` | `/\/login/` |
| `e2e/admin.spec.ts` | `loginAsAdmin` `page.goto('/auth/login')` (~L7) | `/auth/login` | `/login` |
| `e2e/shopping.spec.ts` | `cart page requires auth` `toHaveURL(/\/auth\/login/)` (~L46) | `/\/auth\/login/` | `/\/login/` |

> Non-source references (do not block the fix, update opportunistically for accuracy): `README.md`,
> `.agents/tasks/sprint-review-investigation.md`. The `.next/` build manifests and `tsconfig.tsbuildinfo`
> are regenerated on build and need no manual edit. Note `e2e/auth.spec.ts` asserts the heading
> `name: 'Login'` and `shopping.spec.ts` the "Login to buy" text — these come from page/card content, not
> the path, and stay valid after the move.

#### Preserving the shared auth layout for the moved routes

The shared visual shell is `app/auth/layout.tsx` (two-panel hero + form, typed `LayoutProps<"/auth">`).
Moving the pages out of `app/auth/` would drop that layout. To preserve it with the minimum change and
without duplicating the shell, use a **route group** so the URL has no `auth` segment but the layout
still wraps both pages:

- Rename `app/auth/` → `app/(auth)/` (a route group — parentheses are excluded from the URL, per
  `node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route-groups.md`; the
  implementer MUST confirm this convention in that doc before applying).
- Move `app/(auth)/login/page.tsx` and `app/(auth)/register/page.tsx` (previously under `auth/`).
- Keep `app/(auth)/layout.tsx` (previously `app/auth/layout.tsx`); its typed helper changes from
  `LayoutProps<"/auth">` to the group's generated type (route groups don't add a path segment, so the
  generated `LayoutProps` signature will reflect `/login` + `/register` children — the implementer MUST
  read the regenerated `.next/types` / the layout doc to use the correct helper string rather than
  guessing it).

Result: pages resolve at `/login` and `/register`, and both still render inside the two-panel auth shell.
This is preferred over physically moving the pages to top-level `app/login` + `app/register` and
re-importing the layout, because the route group keeps the shell shared in exactly one place.

### A7 — Tab title missing per route

#### Bug Condition

The root layout sets a default title "RevoShop" with the template `"%s | RevoShop"`. Routes that export
no `metadata`/`generateMetadata` inherit only the bare default, so most pages show "RevoShop" with no
route-specific title.

**Formal Specification:**
```
FUNCTION isBugCondition(route)
  INPUT: route (an app-router route segment)
  OUTPUT: boolean

  RETURN NOT routeOrItsLayoutExports(route, "metadata" OR "generateMetadata")
         AND route != "/"                         // root default is intentional (3.5)
         AND route != "/products/[id]"            // already has generateMetadata (3.5)
END FUNCTION
```

#### Classification of every route (verified via grep for `"use client"` and metadata exports)

**Routes that ALREADY set a title (preserve — 3.5), no change:**
`/` (root default), `/about`, `/categories`, `/dashboard` (layout), `/dashboard/categories`,
`/dashboard/categories/[categories_id]`, `/products/[id]` (and `/dashboard/products/[id]`).

**Server pages missing a title → export `metadata` directly in the existing `page.tsx`:**

| Route | File | Treatment |
| --- | --- | --- |
| `/products` | `app/products/page.tsx` (server, `async` page) | add `export const metadata = { title: "Products" }` |
| `/categories/[categories_id]` | `app/categories/[categories_id]/page.tsx` (verify it is a server component; if dynamic title desired, `generateMetadata`) | `metadata` or `generateMetadata` |
| `/dashboard/products` | `app/dashboard/products/page.tsx` (verify server/client) | if server: `metadata`; if client: add server `layout.tsx` |

> The implementer MUST open each of the above and confirm whether it is a Server Component before
> choosing `metadata` (server) vs a sibling server `layout.tsx` (client). The verified client list below
> is authoritative for the files that definitely need the layout approach.

**Client pages missing a title (`"use client"` at top, verified by grep) → add a small server
`layout.tsx` sibling that exports `metadata` and renders `{children}`:**

| Route | Client page file | New server layout |
| --- | --- | --- |
| `/cart` | `app/cart/page.tsx` | `app/cart/layout.tsx` → `title: "Cart"` |
| `/checkout` | `app/checkout/page.tsx` | `app/checkout/layout.tsx` → `title: "Checkout"` |
| `/orders` | `app/orders/page.tsx` | `app/orders/layout.tsx` → `title: "My Orders"` |
| `/orders/[order_id]` | `app/orders/[order_id]/page.tsx` | `app/orders/[order_id]/layout.tsx` → `title: "Order Details"` |
| `/profile` | `app/profile/page.tsx` | `app/profile/layout.tsx` → `title: "Profile"` |
| `/dashboard/orders` | `app/dashboard/orders/page.tsx` | `app/dashboard/orders/layout.tsx` → `title: "Orders"` (sits under `/dashboard` layout which already guards admin) |
| `/dashboard/orders/[order_id]` | `app/dashboard/orders/[order_id]/page.tsx` | `app/dashboard/orders/[order_id]/layout.tsx` → `title: "Order Details"` |
| `/login`, `/register` (after A1) | client pages | the `(auth)` layout can carry a shared `title` OR each gets `metadata` via its own server layout — pick the `(auth)` layout for one title, or per-page server layouts for distinct titles ("Login" / "Create Account") — implementer's call, kept consistent with the existing template |

Each new `layout.tsx` is a **server** component (no `"use client"`), exports a `metadata` object using the
existing `"%s | RevoShop"` template (so e.g. `title: "Cart"` renders as "Cart | RevoShop"), and renders
only `{children}` typed with `LayoutProps<"/route">` to match the project convention in
`app/dashboard/layout.tsx`.

#### Examples

- Visit `/cart`: tab shows "RevoShop" — **defect** → should be "Cart | RevoShop".
- Visit `/products/[id]`: already uses `generateMetadata` — **correct, preserve** (3.5).
- Visit `/`: shows "RevoShop" default — **correct, preserve** (3.5).

### A10 — Category filter and search not refetched from the API

#### Bug Condition

`app/products/page.tsx` calls `getProducts()` (no args), and `lib/api.ts`'s `getProducts` fetches
`/products` with no query string, then the page filters by `q` and `category` **in memory**. The Flask
API is never asked to filter.

**Formal Specification:**
```
FUNCTION isBugCondition(request)
  INPUT: request (a /products load with q and/or category present)
  OUTPUT: boolean

  RETURN (request.q != "" OR request.category != "")
         AND apiCalledWith(getProducts, params) == NONE   // no query string sent to Flask
END FUNCTION
```

#### Examples

- `/products?q=engine`: full list fetched, filtered client-side — **defect**.
- `/products?category=Brakes`: full list fetched, filtered client-side — **defect**.
- `/products` (no filter): full active catalog — **correct, must be preserved** (3.4).

#### Confirming the real query-param names (REQUIRED before implementation)

The Flask backend is **not in this workspace**; the API base is
`NEXT_PUBLIC_API_BASE_URL` (default `https://revo-otoshop.onrender.com`, per `.env.example`). The exact
query-parameter names (`search` vs `q`, `category` vs `category_id` vs `category_name`) MUST be confirmed
against the live route before writing the fetch — they MUST NOT be hardcoded as a guess.

During this design, a probe of `GET /products?search=engine` returned **HTTP 503** (the Render free tier
appears to be cold/spun down), so the names could not be confirmed here. The implementer MUST confirm via
one of these, in order of preference:

1. **Hit the live API directly** once it is warm, comparing counts:
   - `GET {API_BASE}/products` (baseline total)
   - `GET {API_BASE}/products?search=<term>` vs `?q=<term>` — whichever changes the result set is the
     search param.
   - `GET {API_BASE}/products?category=<name>` vs `?category_id=<id>` vs `?category_name=<name>` —
     whichever filters is the category param, and note whether it expects the category **name** or **id**.
     (The existing `category` deep-links use the category **name**, e.g. `getCategoryHref` in Header and
     the `?category=<name>` links in `app/products/page.tsx`, so confirm whether the API matches by name
     or needs an id lookup via `getCategories()`.)
2. If live confirmation is impossible, inspect the Flask source (separate repo) or its API docs; cite the
   route handler.

**Fallback / safety net:** keep the existing in-memory filtering in `app/products/page.tsx` as a
defensive fallback **only** if the confirmed param semantics are uncertain or the API may ignore unknown
params. If the params are confirmed, prefer removing the redundant in-memory `q`/`category` filtering so
the server is the single source of truth (requirement 2.10). The `is_active` filter in
`getProducts` (`data.products.filter((p) => p.is_active !== false)`) MUST be preserved regardless, since
the API may not filter inactive products.

### F8 — Protected pages redirect inconsistently

#### Bug Condition

`/cart` renders for guests and only redirects on "Proceed to checkout" click. Separately, every guard/page
redirect currently targets `/auth/login` instead of `/login`.

**Formal Specification:**
```
FUNCTION isBugCondition(access)
  INPUT: access (a guest loading a protected page, or any auth redirect)
  OUTPUT: boolean

  RETURN ( access.page == "/cart" AND access.authenticated == false
           AND cartRendersInsteadOfRedirecting(access) )      // 1.11
         OR ( redirectTarget(access) == "/auth/login" )        // 1.12
END FUNCTION
```

#### Examples

- Guest loads `/cart`: cart renders (no redirect on load) — **defect** (1.11).
- Any guard redirect goes to `/auth/login` — **defect** (1.12).
- Admin-with-role visits `/dashboard`: granted — **correct, preserve** (3.7).
- Non-admin visits `/dashboard`: redirected to `/` — **correct, preserve** (3.7).

---

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors (must stay byte-for-byte equivalent for ¬C inputs):**

- Home page still renders `<HeroSlider />` (3.1).
- Add-to-cart still calls `addItem` with the correct product payload, still shows the success toast, and
  still blocks when out of stock (3.2).
- Submitting the search (Enter) still navigates to `/products?q=...`; an empty query still clears to
  `/products` (3.3).
- `/products` with no `q` and no `category` still shows the full active catalog (3.4).
- Routes that already set a title (`/`, `/products/[id]`, and the others listed in A7) keep their title (3.5).
- An already-authenticated user on login/register is still redirected away; a valid `?redirect=` is still
  honored after login (3.6).
- Authenticated users with the right role still reach protected pages; non-admins are still bounced from
  admin-only routes (3.7).
- Category mega-menu, "View all" links, and existing `?category=` deep-links still navigate and filter (3.8).

**Scope:** Any input where the corresponding `isBugCondition` is false must be unaffected. Concretely:
mouse-driven navigation already working, server pages that already have metadata, `/products` with no
filters, authenticated access, and out-of-stock blocking are all out of scope for behavior change.

## Hypothesized Root Cause

1. **R3 — Missing abstraction.** The catalog was built inline before a `ProductGrid` component existed;
   the hero was placed on `/products` instead of being restricted to home.
2. **R6 — Incomplete card UI + wrong responsive class.** The quantity state was stubbed (`useState(1)`
   never updated) and the add-to-cart block carries `hidden md:block`, hiding it on mobile.
3. **R8 — Submit-only handler + abandoned component.** `handleSearch` only runs on form submit; no
   `onChange`-driven debounced URL update exists. `SearchBar.tsx` was written but never wired in.
4. **A1 — Pages placed under `/auth/` segment.** The app router derives the URL from the folder path, so
   `app/auth/login` → `/auth/login`; `/login` has no matching segment → 404. `app/admin/dashboard` is a
   leftover redirect stub.
5. **A7 — No per-route metadata.** Only the root layout, `/about`, `/categories`, `/dashboard`, and the
   `[id]` routes export metadata. Client pages can't export `metadata` at all (Server-Component-only per
   the Next docs), so they were simply left without titles.
6. **A10 — Client-side filtering.** `getProducts()` was called with no params and the page filtered the
   full list in memory, so filters never reach the Flask API.
7. **F8 — Inconsistent/absent guards.** `/cart` has no on-load auth guard (only a checkout-click guard),
   and every redirect string points at the old `/auth/login` path.

## Correctness Properties

Property 1: Bug Condition — Catalog, card, search, routing, titles, and filtering are fixed

_For any_ input where the relevant `isBugCondition` holds (R3, R6, R8, A1, A7, A10, or F8), the fixed
system SHALL produce the corrected behavior: `/products` renders `<ProductGrid products={filtered} />`
with no hero (R3); `ProductCard` shows clamped +/- controls on every viewport and passes the chosen
quantity to `addItem` (R6); the header search updates the `/products` `q` param live, debounced ~300ms,
without a submit (R8); `/login` and `/register` resolve (and `/auth/*` + `app/admin/dashboard` are gone)
(A1); every titleless route sets a `"%s | RevoShop"` title (A7); `q`/`category` filters are forwarded to
the Flask API as query parameters (A10); and guests loading `/cart` are redirected to `/login` on load,
with every auth redirect pointing at `/login` (F8).

**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11, 2.12**

Property 2: Preservation — Non-buggy inputs are unchanged

_For any_ input where none of the bug conditions hold, the fixed system SHALL produce the same result as
the original: the home hero still renders; add-to-cart still calls `addItem` with the correct payload,
toasts, and blocks when out of stock; search-submit still navigates to `/products?q=...` and an empty
query still clears; `/products` with no filters still shows the full active catalog; routes that already
had titles keep them; already-authenticated users are still redirected off login/register and `?redirect=`
is honored; role-correct users still reach protected pages and non-admins are still bounced from admin
routes; and the category mega-menu, "View all", and `?category=` deep-links still work.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8**

## Fix Implementation

### Changes Required

Assuming the root-cause analysis above is correct (the exploratory tests will confirm/refute before the
fix lands):

**R3 — Create `components/ui/ProductGrid.tsx` and recompose `/products`**
- New `ProductGrid` accepting `{ products: Product[] }`, mapping each to `<ProductCard />` (pass the same
  props the page already maps today, including `image_url={product.imageUrl}` and `is_featured`).
- `app/products/page.tsx`: remove `<HeroSlider />`; render `<ProductGrid products={filtered} />`. Keep the
  existing filtering/grouping only as needed (grouping may be retained inside the grid, or flattened —
  the requirement only mandates the grid composition; keep the change minimal and preserve the "no results"
  empty state and the "Showing N results" line).
- Confirm `HeroSlider` remains imported/rendered on the home page `app/page.tsx` (3.1).

**R6 — Quantity controls + always-visible cart action in `ProductCard.tsx`**
- Add visible +/- buttons bound to `quantity`; clamp to `[1, stock]` (`Math.min(stock, Math.max(1, n))`).
- Pass `quantity` to `addItem` (already wired; just make it driven by the controls).
- Change `className="mt-3 hidden md:block"` → `className="mt-3"` (or `block`) so the block shows on all
  viewports. Keep the `isAuthenticated` vs "Login to buy" branch, the out-of-stock disabled state, and the
  success toast exactly as-is (3.2).

**R8 — Live debounced search (single shared implementation)**
- **Decision: implement the debounced live search directly in `Header.tsx`, and delete the orphaned
  `SearchBar.tsx`** (consume the "single shared implementation" clause of 2.5 by having exactly one search
  surface — the header — rather than resurrecting a second component that currently nothing mounts).
  Justification: the live search requirement is specifically about the header field the user already types
  into; `SearchBar.tsx` is a different, standalone form (own styling, "Search"/"Reset" buttons) that no
  layout renders and that would duplicate the header's search. Adopting it would mean either mounting a
  second visible search box or heavily rewriting it to match the header — more change, not less. Removing
  the dead component satisfies "no longer orphaned" (1.5/2.5).
  - *Alternative considered:* move the header's search markup into `SearchBar.tsx` and import it in the
    header. Viable, but a larger refactor of working header layout for no behavioral gain; rejected to keep
    the fix minimal. (If the reviewer prefers a shared component, this is the fallback.)
- In `Header.tsx`: add a debounced effect (~300ms) on `searchQuery` that, while the user types, updates the
  `/products` route's `q` param (e.g. `router.replace`/`push` to `/products?q=...`, or update the query if
  already on `/products`). Preserve `handleSearch` (submit) so Enter still navigates and an empty query
  still clears to `/products` (3.3). Guard against pushing on the very first render seeded from the URL
  (the existing `SearchParamsSync` seeds `searchQuery` from `?q=`), so seeding doesn't trigger a navigation
  loop. Verify `useRouter`/`useSearchParams` usage against `node_modules/next/dist/docs/.../use-router.md`
  and `.../use-search-params.md`.

**A1 — Move auth routes to a `(auth)` route group; remove dead route**
- Convert `app/auth/` → `app/(auth)/` (route group, no URL segment); the pages become
  `app/(auth)/login/page.tsx` and `app/(auth)/register/page.tsx`, so they resolve at `/login` and
  `/register` while still wrapped by `app/(auth)/layout.tsx` (the preserved shared shell). Confirm the
  route-group convention in `.../03-file-conventions/route-groups.md` first.
- Update the moved `layout.tsx`'s `LayoutProps<...>` type argument to the regenerated value (read
  `.next/types` or the layout doc; do not guess the string).
- Update **every** reference in the A1 inventory table (in-app links, redirects, and the four e2e spec
  touchpoints) from `/auth/login`→`/login` and `/auth/register`→`/register`, preserving any
  `?redirect=...` query (cart/checkout).
- Delete `app/admin/dashboard/page.tsx` (and the now-empty `app/admin/` folder) (2.8).

**A7 — Per-route titles**
- Server pages missing a title: add `export const metadata = { title: "..." }` to the existing `page.tsx`
  (e.g. `/products`). Use `generateMetadata` where the title is dynamic.
- Client pages missing a title: add a **server** `layout.tsx` sibling (no `"use client"`) exporting
  `metadata` and rendering `{children}` (list in A7). This is mandated by the docs' Server-Component-only
  rule for metadata.
- Titles use the root `"%s | RevoShop"` template; keep existing titled routes untouched (3.5).

**A10 — Forward filters to the API**
- After confirming the real param names (see A10 "Confirming" section): extend `getProducts` in
  `lib/api.ts` to accept a filter arg (e.g. `getProducts({ search, category }, cacheOptions)`) and append
  the confirmed query parameters to the `/products` request. Preserve the `is_active !== false` filter and
  the existing `CacheOptions` handling.
- `app/products/page.tsx`: pass the parsed `q`/`category` into `getProducts(...)`. Remove the redundant
  in-memory `q`/`category` filtering once params are confirmed (or keep as the documented fallback).
  Preserve the no-filter full-catalog path (3.4) and the category deep-link behavior (3.8).

**F8 — Consistent on-load guards + `/login` targets**
- `app/cart/page.tsx`: add an on-load guard mirroring `/orders` and `/profile` — an effect that, when
  `status === "unauthenticated"`, does `router.replace("/login")` (redirect on load, not just on checkout
  click) (2.11). Keep the authenticated checkout flow intact.
- Change every redirect target to `/login` (covered by the A1 inventory; F8 is the redirect half of that
  same set). Preserve `?redirect=` on cart/checkout and the already-authenticated redirect-away behavior (3.6).

## Testing Strategy

### Validation Approach

Two phases: first surface counterexamples that demonstrate each bug on the **unfixed** code (confirming the
root cause), then verify the fix produces the corrected behavior and preserves everything in 3.x.

### Exploratory Bug Condition Checking

**Goal:** Reproduce each defect before fixing, to confirm or refute the root-cause hypotheses.

**Test Plan & Cases (run on UNFIXED code):**
1. **R3:** Load `/products`; assert a hero element is present (currently true → demonstrates the hero bug)
   and that no `ProductGrid` exists in the tree. *(expected: hero present, grid absent — confirms defect)*
2. **R6 (quantity):** Render `ProductCard`, attempt to select quantity 3, add to cart; assert `addItem`
   received 1. *(expected: 1 — confirms stubbed quantity)*
3. **R6 (mobile):** Render `ProductCard` at < `md` width; assert add-to-cart block is not visible.
   *(expected: hidden — confirms `hidden md:block`)*
4. **R8:** Type into header search without submitting; assert the URL / product list does not change.
   *(expected: no change — confirms submit-only)*
5. **A1:** `GET /login` and `/register`; assert 404. *(expected: 404 — confirms wrong path)*
6. **A7:** Visit `/cart`, `/checkout`, `/orders`, `/profile`; assert `document.title` is "RevoShop".
   *(expected: bare default — confirms missing titles)*
7. **A10:** Load `/products?q=<term>`; assert `getProducts` was called with no query string (spy/log).
   *(expected: no params — confirms in-memory filtering)*
8. **F8:** As guest, load `/cart`; assert the cart renders and no redirect to login occurs on load.
   *(expected: renders — confirms missing on-load guard)*

**Expected counterexamples:** each assertion above fails on fixed code and passes on unfixed code,
pinpointing the defect. If any does NOT reproduce (e.g. A10 actually sends params), re-hypothesize before
fixing.

### Fix Checking

**Goal:** For all inputs where `isBugCondition` holds, the fixed code produces the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := fixed(input)
  ASSERT expectedBehavior(result)
END FOR
```
Concretely: `/products` renders `<ProductGrid>` and no hero; quantity 3 reaches `addItem`; add-to-cart
visible on mobile; typing updates `?q=` after ~300ms; `/login` + `/register` resolve and `/auth/*` +
`/admin/dashboard` 404/are gone; titleless routes now show "X | RevoShop"; `getProducts` is called with the
confirmed filter params; guest hitting `/cart` is redirected to `/login` on load.

### Preservation Checking

**Goal:** For all inputs where no bug condition holds, fixed output equals original output.

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT original(input) == fixed(input)
END FOR
```

**Testing Approach:** Property-based testing is recommended for preservation because it generates many
inputs across the domain (random products, quantities, stock, viewport sizes, routes, auth states) and
catches edge cases manual tests miss, giving a strong guarantee that ¬C behavior is unchanged.

**Test Plan:** Observe the current behavior on UNFIXED code first (hero on home, add-to-cart payload +
toast + out-of-stock block, search-submit navigation + empty-query clear, full catalog with no filters,
existing titles, redirect-away-when-authenticated, role-based access, category deep-links), then write
tests capturing that behavior and re-run after the fix.

**Test Cases:**
1. Home still renders `<HeroSlider />` (3.1).
2. Add-to-cart still calls `addItem` with the right payload + toast; out-of-stock still blocked (3.2).
3. Search Enter still goes to `/products?q=...`; empty query still clears (3.3).
4. `/products` with no `q`/`category` still shows the full active catalog (3.4).
5. `/`, `/products/[id]`, `/about`, `/categories`, `/dashboard*` keep their titles (3.5).
6. Authenticated user on `/login`/`/register` is redirected away; `?redirect=` honored after login (3.6).
7. Role-correct user reaches `/orders`/`/checkout`/`/dashboard/*`/`/profile`; non-admin bounced from admin (3.7).
8. Category mega-menu, "View all", and `?category=` deep-links still navigate/filter (3.8).

### Unit Tests

- `ProductGrid` maps N products to N `ProductCard`s; `/products` composition excludes the hero.
- `ProductCard`: quantity clamps to `[1, stock]`; add passes chosen quantity; add-to-cart block present at
  all widths; out-of-stock disabled.
- Header search: debounce updates `?q=`; submit navigates; empty clears.
- `getProducts(filters)` builds the correct query string from the confirmed param names.
- New `layout.tsx` files export `metadata` with the expected `title`.

### Property-Based Tests

- Random `(stock, intendedQty)` → added quantity equals `clamp(intendedQty, 1, stock)` and never exceeds
  stock (R6).
- Random non-filter `/products` loads → fixed catalog equals original catalog (A10 preservation / 3.4).
- Random auth states × protected routes → guests always land on `/login`; authorized users always pass
  (F8 / 3.7).

### Integration Tests (Playwright, `e2e/`)

The existing specs encode the OLD `/auth/*` paths and MUST be updated alongside the route move (see A1
inventory). After updating:
- `e2e/auth.spec.ts`: `/login` and `/register` load; redirect assertions use `/\/login/`.
- `e2e/shopping.spec.ts`: products page + search; cart-requires-auth now asserts `/\/login/`; "Login to buy"
  on product card still visible for guests.
- `e2e/admin.spec.ts`: `loginAsAdmin` navigates to `/login`.
- Verify per-route titles and live search typing in the shopping flow.

### Verification Commands (run from `module-3-cp-2/`)

- `npm run build` — must compile with no type errors (the generated `PageProps`/`LayoutProps` types will
  catch a wrong route string on new layouts, and dead `/auth/*` imports will surface).
- `npm run lint` — must pass with no new warnings.
- `npx playwright test` — run the updated e2e specs (requires the app running / the Playwright config's
  `baseURL` `http://localhost:3000`; start the dev server manually first — do not launch it from an agent
  shell).
- Re-read the relevant `node_modules/next/dist/docs/` guides before writing any routing/metadata/layout code.
