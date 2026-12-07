# Bugfix Requirements Document

## Introduction

A code review of the Next.js (app router) + Flask e-commerce app in `module-3-cp-2/` flagged seven defects spanning the product catalog, product card interactions, live search, route structure, per-route tab titles, server-side filtering, and authentication guards. This document captures each defect as a distinct bug condition with the current (defective) behavior, the expected (correct) behavior, and the surrounding behavior that must be preserved.

Each review finding maps to one numbered scenario pair below:

- R3 → scenario 1 (catalog does not compose a ProductGrid)
- R6 → scenario 2 (ProductCard quantity counter missing / cart hidden on mobile)
- R8 → scenario 3 (search does not filter live)
- A1 → scenario 4 (auth routes not at `/login` and `/register`)
- A7 → scenario 5 (tab title missing per route)
- A10 → scenario 6 (category filter + search not refetched from API)
- F8 → scenario 7 (protected pages redirect inconsistently)

## Bug Analysis

### Current Behavior (Defect)

**R3 — Catalog does not compose a ProductGrid**

1.1 WHEN a user opens `/products` THEN the system renders `<HeroSlider />` followed by products grouped by category into horizontally scrolling rows built directly from `<ProductCard />`, with no `ProductGrid` component involved (no `components/ui/ProductGrid.tsx` exists).

**R6 — Quantity counter missing and cart action hidden on mobile**

1.2 WHEN a user views a `ProductCard` THEN the system keeps the add-to-cart quantity fixed at the `useState(1)` default because no +/- controls are rendered, so every add-to-cart action adds exactly 1 unit regardless of intent.

1.3 WHEN a user views a `ProductCard` on a viewport narrower than the `md` breakpoint THEN the system hides the entire add-to-cart block (`hidden md:block`), so mobile users cannot add the product to the cart at all.

**R8 — Search does not filter live**

1.4 WHEN a user types into the search field in `components/layout/Header.tsx` THEN the system does nothing until the form is submitted, at which point it navigates to `/products?q=...`; results never update live as the user types.

1.5 WHEN the app renders THEN the system never imports or mounts `components/ui/SearchBar.tsx`, leaving that component unused.

**A1 — Auth routes not at the required paths**

1.6 WHEN a user navigates to `/login` or `/register` THEN the system returns a 404 because the pages live at `/auth/login` and `/auth/register` instead.

1.7 WHEN components link to or redirect toward authentication (ProductCard, Header, MobileBottomNav, DashboardShell, AdminGuard, profile page, orders pages, cart page) THEN the system points at `/auth/login` (and `/auth/register`).

1.8 WHEN the app is built THEN the system still includes a leftover, unused `app/admin/dashboard` route.

**A7 — Tab title missing per route**

1.9 WHEN a user visits any of the routes without their own metadata (including `/products`, `/cart`, `/checkout`, `/orders`, `/orders/[order_id]`, `/dashboard/orders`, `/dashboard/products`, and the other routes among the 13 of 21 that set no title) THEN the system shows only the root default title "RevoShop" rather than a route-specific title.

**A10 — Category filter and search not refetched from the API**

1.10 WHEN a user applies a `q` (search) or `category` filter on `/products` THEN the system calls `getProducts()` with no parameters, fetches the full product list, and filters by `q` and `category` in memory, so the Flask API is never asked to filter.

**F8 — Protected pages redirect inconsistently**

1.11 WHEN an unauthenticated (guest) user loads `/cart` THEN the system renders the cart normally and only redirects to login when the "Proceed to checkout" button is clicked, leaving the cart page open to guests on load.

1.12 WHEN any guard or page redirects an unauthenticated user (AdminGuard, Header/MobileBottomNav/DashboardShell/profile logout, orders pages, cart checkout) THEN the system redirects to `/auth/login` instead of `/login`.

### Expected Behavior (Correct)

**R3 — Catalog composes a ProductGrid**

2.1 WHEN a user opens `/products` THEN the system SHALL render a `components/ui/ProductGrid.tsx` component that accepts `products: Product[]` and maps each to a `<ProductCard />`, with the page rendering `<ProductGrid products={filtered} />`; the hero slider SHALL appear only on the home page and SHALL NOT be rendered on `/products`.

**R6 — Quantity counter present and cart action visible everywhere**

2.2 WHEN a user views a `ProductCard` THEN the system SHALL render visible +/- quantity controls, clamp the selected quantity between 1 and the product's `stock`, and pass the selected quantity to `addItem` so the cart receives the chosen amount.

2.3 WHEN a user views a `ProductCard` on any viewport (including below the `md` breakpoint) THEN the system SHALL show the add-to-cart block so mobile users can add to cart.

**R8 — Search filters live**

2.4 WHEN a user types into the search field THEN the system SHALL filter live as the user types, debounced by roughly 300ms, updating the `/products` query (the `q` parameter) without requiring a form submit.

2.5 WHEN live search is implemented THEN the system SHALL use the `SearchBar` component (or an equivalent single shared implementation) so search behavior is consistent and the component is no longer orphaned.

**A1 — Auth routes at the required paths**

2.6 WHEN a user navigates to `/login` or `/register` THEN the system SHALL serve the login and register pages at those paths, preserving the existing auth layout (shared visual shell).

2.7 WHEN components link to or redirect toward authentication THEN the system SHALL target `/login` (and `/register`) in every reference (ProductCard, Header, MobileBottomNav, DashboardShell, AdminGuard, profile page, orders pages, cart page, and any other reference found).

2.8 WHEN the app is built THEN the system SHALL NOT include the unused `app/admin/dashboard` route (it is removed).

**A7 — Tab title present per route**

2.9 WHEN a user visits any route THEN the system SHALL set a route-appropriate tab title using the existing `"%s | RevoShop"` template: server pages SHALL export `metadata` (or `generateMetadata`) directly, and client-component pages SHALL gain a small server `layout.tsx` that exports `metadata`.

**A10 — Category filter and search refetched from the API**

2.10 WHEN a user applies a `q` or `category` filter on `/products` THEN the system SHALL pass those filters into `getProducts()`, which SHALL forward them to the Flask API as query parameters so the server performs the filtering. (The exact query-parameter names must be confirmed against the live Flask route before implementation — the Flask backend is not part of this workspace.)

**F8 — Protected pages redirect consistently**

2.11 WHEN an unauthenticated (guest) user loads `/cart` THEN the system SHALL redirect them to `/login` on load, consistent with the other protected pages.

2.12 WHEN any guard or page redirects an unauthenticated user THEN the system SHALL redirect to `/login` in every case.

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a user opens the home page THEN the system SHALL CONTINUE TO render the `<HeroSlider />`.

3.2 WHEN an authenticated user adds a product to the cart THEN the system SHALL CONTINUE TO call `addItem` with the correct product payload and surface the existing success toast, and SHALL CONTINUE TO block adding when the product is out of stock.

3.3 WHEN a user submits the search field (e.g. presses Enter) THEN the system SHALL CONTINUE TO navigate to `/products` with the `q` parameter, and an empty query SHALL CONTINUE TO clear the search.

3.4 WHEN a user browses `/products` with no `q` and no `category` filter THEN the system SHALL CONTINUE TO display the full, active product catalog.

3.5 WHEN a user visits a route that already sets its own title (the root default "RevoShop" and `products/[id]` via `generateMetadata`) THEN the system SHALL CONTINUE TO show that title.

3.6 WHEN an already-authenticated user visits the login or register page THEN the system SHALL CONTINUE TO redirect them away (e.g. to `/` or the admin dashboard) as it does today, and SHALL CONTINUE TO honor a valid `redirect` query parameter after login.

3.7 WHEN an authenticated user with the correct role accesses a protected page (`/orders`, `/checkout`, `/dashboard/*`, `/profile`) THEN the system SHALL CONTINUE TO grant access, and non-admin users SHALL CONTINUE TO be redirected away from admin-only routes.

3.8 WHEN the category mega-menu, "View all" category links, and existing category deep-links on `/products` are used THEN the system SHALL CONTINUE TO navigate and filter as they do today.
