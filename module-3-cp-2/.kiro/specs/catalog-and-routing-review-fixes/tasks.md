# Implementation Plan

## Overview

This plan fixes the seven review defects (R3, R6, R8, A1, A7, A10, F8) for the Next.js (app router) +
Flask app in `module-3-cp-2/`. The exploratory tests (tasks 1–2) run on the UNFIXED code first, then the
fixes land (tasks 3–8), then everything is verified (task 9). The coupled A1 route move and F8 redirect
targets are done together (task 6) so every `/auth/login` / `/auth/register` reference in the design's
inventory table is updated exactly once and none is left dangling.

## Task Dependency Graph

```
0  Re-read bundled Next.js guides
│   (gates every routing/metadata/layout fix: 5, 6, 7)
│
├─ 1  Bug condition exploration tests ─┐
├─ 2  Preservation property tests ─────┤ (both run on UNFIXED code, before any fix)
│                                       │
│   ┌───────────────────────────────────┘
│   ▼
│  3  R3 — ProductGrid catalog
│  4  R6 — quantity + always-visible cart action
│  5  R8 — live debounced header search      (depends on 0)
│  6  A1 + F8 — coupled auth route move + redirects (depends on 0)
│       6.1 route-group move ─► 6.2 in-app links ─► 6.3 redirects + /cart guard
│  7  A7 — per-route tab titles               (depends on 0; 7 relates to 6 for /login,/register titles)
│  8  A10 — forward q/category filters
│       8.1 confirm Flask param names ─► 8.2 wire getProducts   (8.1 gates 8.2)
│
▼
9  Verification — build, lint, e2e, fix/preservation tests   (depends on 3–8)
│       9.1 exploration tests pass, 9.2 preservation tests pass,
│       9.3 update e2e specs, 9.4 run build/lint/playwright
▼
10 Checkpoint — ensure all tests pass   (last; depends on 9)
```

Ordering summary:

- Task 0 gates tasks 5, 6, and 7 (all routing/metadata/layout work).
- Tasks 1 and 2 run on the unfixed code, before the fixes in tasks 3–8.
- Task 6 is the coupled A1 + F8 work; its subtasks run in order 6.1 → 6.2 → 6.3.
- Task 8.1 gates task 8.2 (confirm the real Flask param names before wiring `getProducts`).
- Task 9 (verification) depends on tasks 3–8 being complete.
- Task 10 (checkpoint) runs last, after task 9.

```json
{
  "waves": [
    {
      "wave": 1,
      "tasks": ["0"],
      "dependsOn": [],
      "description": "Re-read the bundled Next.js guides; gates every routing/metadata/layout fix (tasks 5, 6, 7)."
    },
    {
      "wave": 2,
      "tasks": ["1", "2"],
      "dependsOn": [],
      "description": "Exploration tests (task 1) and preservation tests (task 2) run on the UNFIXED code, in parallel, before any fix."
    },
    {
      "wave": 3,
      "tasks": ["3", "4", "5", "6", "7", "8"],
      "dependsOn": ["0", "1", "2"],
      "description": "The fixes. Tasks 5, 6, and 7 depend on task 0. Task 6 subtasks run sequentially (6.1 → 6.2 → 6.3). Task 8.1 gates task 8.2. Tasks 3 and 4 have no task-0 gate.",
      "subtaskOrder": {
        "6": ["6.1", "6.2", "6.3"],
        "8": ["8.1", "8.2"]
      }
    },
    {
      "wave": 4,
      "tasks": ["9"],
      "dependsOn": ["3", "4", "5", "6", "7", "8"],
      "description": "Verification (build, lint, e2e, fix/preservation tests); depends on all fixes in tasks 3–8."
    },
    {
      "wave": 5,
      "tasks": ["10"],
      "dependsOn": ["9"],
      "description": "Checkpoint; runs last, after verification."
    }
  ]
}
```

## Tasks

- [x] 0. Re-read the bundled Next.js guides before writing any routing/metadata/layout code
  - **Mandatory per `module-3-cp-2/AGENTS.md`**: this Next.js build may differ from training data — read the
    bundled docs, do not rely on memory.
  - Re-read `module-3-cp-2/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/route-groups.md`
    (confirms `(auth)` route-group URL behavior for task 6).
  - Re-read `module-3-cp-2/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/layout.md`
    (confirms `layout.tsx` conventions + `children`/`LayoutProps` for tasks 6 and 7).
  - Re-read `module-3-cp-2/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-metadata.md`
    (confirms `metadata` / `generateMetadata` is Server-Component-only — the A7 constraint, task 7).
  - Re-read `module-3-cp-2/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-router.md`
    and `.../use-search-params.md` (confirms `useRouter`/`useSearchParams` usage for the live search, task 5).
  - Also skim `.../03-file-conventions/page.md` and `.../04-functions/navigation.md` / `.../redirect.md` for
    the `PageProps` helper and `redirect()` behavior used by the route moves.
  - Do not write routing, metadata, or layout code until these are re-read.
  - _Requirements: 2.6, 2.7, 2.8, 2.9_

- [x] 1. Write bug condition exploration tests (BEFORE implementing any fix)
  - **Property 1: Bug Condition** - Catalog, card, search, routing, titles, and filtering defects reproduce
  - **CRITICAL**: These tests MUST FAIL on the unfixed code — failure confirms the bugs exist.
  - **DO NOT attempt to fix the test or the code when it fails.**
  - **NOTE**: These assertions encode the expected (fixed) behavior; they validate the fix when they pass after implementation.
  - **GOAL**: Surface concrete counterexamples that demonstrate each defect, per the design "Exploratory Bug Condition Checking" plan.
  - **Scoped PBT Approach**: These bugs are deterministic — scope each property to the concrete failing case(s) below for reproducibility.
  - R3: load `/products`; assert a `<HeroSlider />` element is present (defect) and that no `ProductGrid` exists in the tree (`components/ui/ProductGrid.tsx` / `app/products/page.tsx`).
  - R6 (quantity): render `components/ui/ProductCard.tsx`, attempt to select quantity 3, add to cart; assert `addItem` received 1.
  - R6 (mobile): render `ProductCard` at a viewport below the `md` breakpoint; assert the add-to-cart block is not visible (`hidden md:block`).
  - R8: type into the `components/layout/Header.tsx` search field without submitting; assert the URL / `?q=` does not change.
  - A1: `GET /login` and `/register`; assert 404 (pages live at `app/auth/login` / `app/auth/register`).
  - A7: visit `/cart`, `/checkout`, `/orders`, `/profile`; assert `document.title` is the bare "RevoShop" default.
  - A10: load `/products?q=<term>`; assert `getProducts` (`lib/api.ts`) was called with no query string (spy/log).
  - F8: as a guest, load `/cart`; assert the cart renders and no redirect to `/login` happens on load.
  - Run all on UNFIXED code.
  - **EXPECTED OUTCOME**: every assertion FAILS on unfixed code (this is correct — it proves the bugs exist).
  - Document the counterexamples found (e.g. "`/products` renders HeroSlider and no ProductGrid", "add passes qty=1 for intended 3", "`GET /login` → 404"). If any defect does NOT reproduce (e.g. A10 already sends params), re-hypothesize before fixing.
  - Mark complete when the tests are written, run, and the failures are documented.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6, 1.9, 1.10, 1.11_

- [x] 2. Write preservation property tests (BEFORE implementing any fix)
  - **Property 2: Preservation** - Non-buggy behavior is unchanged
  - **IMPORTANT**: Follow observation-first methodology — observe the UNFIXED behavior, then assert it.
  - Observe + assert: home page (`app/page.tsx`) renders `<HeroSlider />` (3.1).
  - Observe + assert: add-to-cart calls `addItem` with the correct product payload, shows the success toast, and blocks when out of stock (`components/ui/ProductCard.tsx`) (3.2).
  - Observe + assert: pressing Enter in the header search navigates to `/products?q=...`, and an empty query clears to `/products` (`components/layout/Header.tsx`) (3.3).
  - Observe + assert: `/products` with no `q` and no `category` shows the full active catalog (`app/products/page.tsx`, `lib/api.ts` `is_active !== false` filter) (3.4).
  - Observe + assert: routes that already set a title keep it — `/` (root default), `/products/[id]` (`generateMetadata`), `/about`, `/categories`, `/dashboard*` (3.5).
  - Observe + assert: an already-authenticated user on login/register is redirected away, and a valid `?redirect=` is honored after login (3.6).
  - Observe + assert: role-correct users reach `/orders`, `/checkout`, `/dashboard/*`, `/profile`; non-admins are bounced from admin-only routes (`components/AdminGuard.tsx`) (3.7).
  - Observe + assert: category mega-menu, "View all" links, and existing `?category=` deep-links navigate/filter (`components/layout/Header.tsx`, `app/products/page.tsx`) (3.8).
  - Property-based where useful: random `(stock, intendedQty)` add quantities; random non-filter `/products` loads; random auth-state × protected-route combinations.
  - Run on UNFIXED code.
  - **EXPECTED OUTCOME**: all tests PASS on unfixed code (this is the baseline to preserve).
  - Mark complete when the tests are written, run, and passing on unfixed code.
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

- [x] 3. R3 — Compose the catalog from a ProductGrid
  - [x] 3.1 Create `components/ui/ProductGrid.tsx` and recompose `/products`
    - Create `components/ui/ProductGrid.tsx` accepting `{ products: Product[] }`, mapping each to a `<ProductCard />` with the same props the page maps today (including `image_url={product.imageUrl}` and `is_featured`).
    - Edit `app/products/page.tsx`: remove `<HeroSlider />`; render `<ProductGrid products={filtered} />`. Keep the change minimal and preserve the "no results" empty state and the "Showing N results" line.
    - Confirm `HeroSlider` is still imported/rendered on `app/page.tsx` (home-only).
    - _Bug_Condition: isBugCondition(route) — route == "/products" AND (no ProductGrid OR hero rendered)_
    - _Expected_Behavior: `/products` renders `<ProductGrid products={filtered} />` with no hero_
    - _Preservation: hero still renders on home (3.1); no-filter full catalog preserved (3.4)_
    - _Requirements: 2.1_

- [x] 4. R6 — Quantity controls and always-visible cart action
  - [x] 4.1 Add clamped +/- controls and show the cart block on all viewports in `components/ui/ProductCard.tsx`
    - Add visible +/- buttons bound to `quantity`; clamp to `[1, stock]` with `Math.min(stock, Math.max(1, n))`.
    - Pass the selected `quantity` to `addItem` (make the existing call driven by the controls).
    - Change `className="mt-3 hidden md:block"` → `className="mt-3"` so the add-to-cart block shows below the `md` breakpoint.
    - Keep the `isAuthenticated` vs "Login to buy" branch, the out-of-stock disabled state, and the success toast unchanged.
    - _Bug_Condition: isBugCondition(cardRender) — (no +/- controls AND intendedQty > 1) OR (viewport < md AND add-to-cart hidden)_
    - _Expected_Behavior: clamped +/- controls on every viewport; chosen quantity passed to `addItem`_
    - _Preservation: `addItem` payload + toast + out-of-stock block unchanged (3.2)_
    - _Requirements: 2.2, 2.3_

- [x] 5. R8 — Live debounced header search (single shared implementation)
  - [x] 5.1 Implement debounced live search in `components/layout/Header.tsx` and remove the orphaned component
    - Add a ~300ms debounced effect on `searchQuery` that updates the `/products` route's `q` param while typing (e.g. `router.replace`/`push` to `/products?q=...`, or update the query if already on `/products`).
    - Guard against navigating on the first render seeded from the URL (the existing `SearchParamsSync` seeds `searchQuery` from `?q=`) so seeding does not trigger a navigation loop.
    - Preserve `handleSearch` (submit) so Enter still navigates and an empty query still clears to `/products`.
    - Delete the orphaned `components/ui/SearchBar.tsx` so there is exactly one search surface (satisfies "no longer orphaned").
    - Verify `useRouter` / `useSearchParams` usage against the guides re-read in task 0.
    - _Bug_Condition: isBugCondition(typingEvent) — userIsTyping AND NOT formSubmitted AND productList didNotUpdate after ~300ms_
    - _Expected_Behavior: typing updates `/products` `?q=` live, debounced ~300ms, without a submit; `SearchBar.tsx` removed_
    - _Preservation: Enter still navigates to `/products?q=...`; empty query still clears (3.3)_
    - _Requirements: 2.4, 2.5_

- [x] 6. A1 + F8 — Move auth routes and make every redirect target `/login` (COUPLED — do together)

  > These two fixes share the single set of `/auth/login` / `/auth/register` references. Update them in one
  > pass using the design's "Complete reference inventory" table so no reference is left dangling. A1 is the
  > route move + in-app links; F8 is the redirect half of the same set plus the new on-load cart guard.
  - [x] 6.1 Convert `app/auth/` to the `(auth)` route group and delete the dead admin route
    - Rename `app/auth/` → `app/(auth)/` (route group — parentheses excluded from the URL; confirm via the route-groups doc from task 0) so pages resolve at `/login` and `/register`.
    - Move `app/(auth)/login/page.tsx` and `app/(auth)/register/page.tsx`; keep `app/(auth)/layout.tsx` (the shared two-panel shell).
    - Update the moved layout's `LayoutProps<...>` type argument to the regenerated value — read `.next/types` / the layout doc; do not guess the string.
    - Delete `app/admin/dashboard/page.tsx` and the now-empty `app/admin/` folder.
    - _Bug_Condition: isBugCondition(path) — (path IN ["/login","/register"] AND resolvesTo404) OR (path == "/admin/dashboard" AND routeExists)_
    - _Expected_Behavior: `/login` + `/register` resolve inside the shared shell; `/auth/*` and `/admin/dashboard` are gone_
    - _Preservation: shared auth layout still wraps both pages; already-authenticated redirect-away + `?redirect=` honored (3.6)_
    - _Requirements: 2.6, 2.8_

  - [x] 6.2 Update every in-app `Link href` to `/login` / `/register` (A1 inventory)
    - `components/ui/ProductCard.tsx`: "Login to buy" `<Link href>` `/auth/login` → `/login` (~L150).
    - `components/layout/Header.tsx`: desktop account `<Link href>` `/auth/login` → `/login` (~L258); tablet nav `<Link href>` + `linkClass("/auth/login")` + `isActiveRoute` → `/login` (~L322).
    - `components/layout/MobileBottomNav.tsx`: `<Link href>` + `isActive("/auth/login")` → `/login` (~L135).
    - `app/(auth)/login/page.tsx`: "Create one" `<Link href>` `/auth/register` → `/register` (~L117).
    - `app/(auth)/register/page.tsx`: "Already have an account" `<Link href>` `/auth/login` → `/login` (~L172).
    - `components/layout/Footer.tsx`: already `/login` — confirm, no change (target reference).
    - _Bug_Condition: any in-app auth link still points at `/auth/login` or `/auth/register`_
    - _Expected_Behavior: every in-app auth link targets `/login` / `/register`_
    - _Preservation: navigation behavior otherwise unchanged (3.8)_
    - _Requirements: 2.7_

  - [x] 6.3 Update every `router.replace` / `router.push` redirect to `/login` and add the on-load `/cart` guard (F8 inventory)
    - `components/AdminGuard.tsx`: unauthenticated `router.replace` `/auth/login` → `/login` (~L18).
    - `components/layout/Header.tsx`: `handleLogout` `router.replace` → `/login` (~L120).
    - `components/layout/MobileBottomNav.tsx`: `handleLogout` `router.replace` → `/login` (~L54).
    - `components/layout/DashboardShell.tsx`: `handleLogout` `router.replace` → `/login` (~L33).
    - `app/profile/page.tsx`: guard `router.replace` (~L15) + `handleLogout` `router.replace` (~L21) → `/login`.
    - `app/orders/page.tsx`: guard `router.replace` → `/login` (~L20).
    - `app/orders/[order_id]/page.tsx`: guard `router.replace` → `/login` (~L23).
    - `app/checkout/page.tsx`: guard `router.push` (~L125) + submit `router.push` (~L161) → `/login`, preserving `?redirect=`.
    - `app/cart/page.tsx`: change `handleCheckout` `router.push(/auth/login?redirect=...)` → `/login` preserving `?redirect` (~L18), AND add an on-load guard mirroring `/orders`/`/profile` — an effect that does `router.replace("/login")` when `status === "unauthenticated"`, so guests are redirected on load, not just on checkout click. Keep the authenticated checkout flow intact.
    - Final sweep: grep `app`, `components`, `hooks`, `lib`, `context` for any remaining `/auth/login` or `/auth/register` (excluding `.next`, `.agents`) and confirm none remain in source.
    - _Bug_Condition: isBugCondition(access) — (guest loads /cart AND cart renders instead of redirecting) OR (redirectTarget == "/auth/login")_
    - _Expected_Behavior: guest loading `/cart` is redirected to `/login` on load; every auth redirect targets `/login`_
    - _Preservation: role-correct users still reach protected pages, non-admins still bounced; `?redirect=` + redirect-away still honored (3.6, 3.7)_
    - _Requirements: 2.7, 2.11, 2.12_

- [x] 7. A7 — Per-route tab titles using the `"%s | RevoShop"` template
  - [x] 7.1 Add `metadata` to titleless server pages
    - `app/products/page.tsx` (async server page): add `export const metadata = { title: "Products" }`.
    - `app/categories/[categories_id]/page.tsx`: confirm it is a server component, then add `metadata` (or `generateMetadata` if a dynamic title is desired).
    - `app/dashboard/products/page.tsx`: confirm server vs client — if server, add `metadata`; if client, add a server `layout.tsx` instead (see 7.2).
    - Leave routes that already set a title untouched: `/` (root default), `/products/[id]`, `/about`, `/categories`, `/dashboard*`.
    - _Bug_Condition: isBugCondition(route) — route exports no metadata/generateMetadata AND route != "/" AND route != "/products/[id]"_
    - _Expected_Behavior: each titleless server route shows "X | RevoShop"_
    - _Preservation: already-titled routes keep their title (3.5)_
    - _Requirements: 2.9_

  - [x] 7.2 Add server `layout.tsx` siblings exporting `metadata` for titleless client pages
    - These pages are `"use client"`, so (per the generate-metadata doc) they cannot export `metadata` — add a **server** `layout.tsx` (no `"use client"`) exporting `metadata` and rendering `{children}`, typed with `LayoutProps<"/route">` to match `app/dashboard/layout.tsx`:
      - `app/cart/layout.tsx` → `title: "Cart"`
      - `app/checkout/layout.tsx` → `title: "Checkout"`
      - `app/orders/layout.tsx` → `title: "My Orders"`
      - `app/orders/[order_id]/layout.tsx` → `title: "Order Details"`
      - `app/profile/layout.tsx` → `title: "Profile"`
      - `app/dashboard/orders/layout.tsx` → `title: "Orders"`
      - `app/dashboard/orders/[order_id]/layout.tsx` → `title: "Order Details"`
    - For the moved `/login` + `/register` (task 6): give titles via the `(auth)` layout (one shared title) or per-page server layouts ("Login" / "Create Account") — keep consistent with the template.
    - All new layouts use the root `"%s | RevoShop"` template (e.g. `title: "Cart"` → "Cart | RevoShop").
    - _Bug_Condition: isBugCondition(route) — client route exports no metadata via itself or a layout_
    - _Expected_Behavior: each titleless client route shows "X | RevoShop" via its server layout_
    - _Preservation: already-titled routes keep their title (3.5)_
    - _Requirements: 2.9_

- [x] 8. A10 — Forward `q` / `category` filters to the Flask API
  - [x] 8.1 Confirm the real Flask query-param names BEFORE wiring `getProducts`
    - **REQUIRED before coding** — the Flask backend is not in this workspace; the base is `NEXT_PUBLIC_API_BASE_URL` (default `https://revo-otoshop.onrender.com`, per `.env.example`). Do NOT hardcode a guess.
    - Hit the live API and compare result counts: `GET {API_BASE}/products` (baseline) vs `?search=<term>` vs `?q=<term>` to find the search param; `?category=<name>` vs `?category_id=<id>` vs `?category_name=<name>` to find the category param, noting whether it expects the category **name** or **id** (existing deep-links use the category name).
    - During design a probe returned HTTP 503 (Render cold start); if the API is still unreachable, inspect the Flask source / API docs and cite the route handler.
    - **Fallback (per design):** if the confirmed param semantics stay uncertain, keep the existing in-memory `q`/`category` filtering as a defensive fallback. Preserve the `is_active !== false` filter regardless.
    - Record the confirmed param names (and name-vs-id for category) for task 8.2.
    - _Requirements: 2.10_

  - [x] 8.2 Extend `getProducts` and pass filters from `/products`
    - `lib/api.ts`: extend `getProducts` to accept a filter arg (e.g. `getProducts({ search, category }, cacheOptions)`) and append the confirmed query parameters to the `/products` request. Preserve the `is_active !== false` filter and the existing `CacheOptions` handling.
    - `app/products/page.tsx`: pass the parsed `q` / `category` into `getProducts(...)`. Remove the redundant in-memory `q`/`category` filtering once params are confirmed (or keep as the documented fallback from 8.1).
    - Preserve the no-filter full-catalog path and the `?category=` deep-link behavior.
    - _Bug_Condition: isBugCondition(request) — (q != "" OR category != "") AND getProducts called with no query string_
    - _Expected_Behavior: `q`/`category` forwarded to the Flask API as query parameters; server does the filtering_
    - _Preservation: no-filter load still shows the full active catalog (3.4); category deep-links still filter (3.8)_
    - _Requirements: 2.10_

- [x] 9. Verification — build, lint, e2e, and the fix/preservation tests
  - [x] 9.1 Verify the bug condition exploration tests now pass
    - **Property 1: Expected Behavior** - Catalog, card, search, routing, titles, and filtering are fixed
    - **IMPORTANT**: Re-run the SAME tests from task 1 — do NOT write new tests.
    - **EXPECTED OUTCOME**: every assertion now PASSES (confirms R3, R6, R8, A1, A7, A10, F8 are fixed).
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11, 2.12_

  - [x] 9.2 Verify the preservation tests still pass
    - **Property 2: Preservation** - Non-buggy behavior is unchanged
    - **IMPORTANT**: Re-run the SAME tests from task 2 — do NOT write new tests.
    - **EXPECTED OUTCOME**: all tests still PASS (no regressions in 3.1–3.8).
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8_

  - [x] 9.3 Update the Playwright e2e specs that hard-code the old `/auth/*` paths
    - `e2e/auth.spec.ts`: `page.goto('/auth/login')` (×2) → `/login`; `page.goto('/auth/register')` → `/register`; redirect assertions `toHaveURL(/\/auth\/login/)` (cart, checkout, orders) → `/\/login/`. (Heading `name: 'Login'` stays — it comes from page content, not the path.)
    - `e2e/admin.spec.ts`: `loginAsAdmin` `page.goto('/auth/login')` → `/login` (~L7).
    - `e2e/shopping.spec.ts`: "cart page requires auth" `toHaveURL(/\/auth\/login/)` → `/\/login/` (~L46). ("Login to buy" text stays — card content.)
    - Add/extend coverage for the fixes: `/login` + `/register` load; per-route titles; live search typing in the shopping flow.
    - _Requirements: 2.6, 2.7, 2.11, 2.12_

  - [x] 9.4 Run the verification commands from `module-3-cp-2/`
    - `npm run build` — must compile with no type errors (the generated `PageProps`/`LayoutProps` types catch a wrong route string on new layouts; dead `/auth/*` imports surface here).
    - `npm run lint` — must pass with no new warnings.
    - `npx playwright test` — run the updated e2e specs. The Playwright config `baseURL` is `http://localhost:3000`; the dev server must be started manually in a separate terminal (do not launch it from an agent shell).
    - Fix any failures before closing out.
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 2.10, 2.11, 2.12_

- [x] 10. Checkpoint — Ensure all tests pass
  - Confirm tasks 9.1–9.4 all pass: exploration tests now pass, preservation tests still pass, `npm run build` and `npm run lint` are clean, and the updated Playwright specs pass.
  - Confirm no `/auth/login` or `/auth/register` reference remains in source (final grep from task 6.3).
  - Ask the user if any questions arise.

## Notes

- **Test-first ordering is mandatory.** Tasks 1 and 2 run on the UNFIXED code before any fix lands: the
  exploration tests (task 1) must FAIL to confirm the bugs exist, and the preservation tests (task 2) must
  PASS to capture the baseline behavior to preserve. Do not fix code in response to a failing task-1 test.
- **Task 0 is a hard gate.** Per `module-3-cp-2/AGENTS.md`, this Next.js build may differ from training data;
  re-read the bundled `node_modules/next/dist/docs/` guides before writing any routing, metadata, or layout
  code (tasks 5, 6, 7). Do not guess `LayoutProps`/`PageProps` route-string type arguments — read `.next/types`.
- **A1 and F8 are coupled (task 6).** They share the single set of `/auth/login` / `/auth/register`
  references; update them in one pass using the design's reference inventory so none is left dangling. Finish
  with the grep sweep in 6.3.
- **Task 8.1 gates 8.2.** The Flask backend is external (`NEXT_PUBLIC_API_BASE_URL`); confirm the real
  `search`/`category` param names (and name-vs-id) against the live API or Flask source before wiring
  `getProducts`. If the semantics stay uncertain, keep the in-memory filtering as the documented fallback.
  Preserve the `is_active !== false` filter either way.
- **Verification (task 9) depends on tasks 3–8** and must run from `module-3-cp-2/`. The Playwright `baseURL`
  is `http://localhost:3000`; start the dev server manually in a separate terminal — do not launch it from an
  agent shell.
- **Property annotations:** Property 1 = Bug Condition / Expected Behavior (exploration), Property 2 =
  Preservation. The `**Property N:**` format is required for hover status.
