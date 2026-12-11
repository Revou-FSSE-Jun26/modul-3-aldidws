# RevoShop

**Live demo:** https://revo-otoshop.vercel.app

A [Next.js](https://nextjs.org) storefront (App Router) for an automotive parts shop. Product, category, and order data is served by an external REST API, and authentication (register / login / profile) is handled by the same backend. A client-side shopping cart lets users collect items before checking out, and an admin dashboard provides CRUD management for products, categories, and orders.

## Overview

RevoShop is the frontend for an online automotive parts store ("Revo Otoshop"). It lets shoppers browse a product catalog, filter it with live search and a **vehicle fitment selector**, drill into product and category detail pages, and collect items in a cart that survives page reloads. Signed-in users can check out to create an order and review their past orders, while admins get a separate dashboard for managing the catalog and fulfilling orders.

The app is built entirely on the Next.js App Router and talks to an external REST backend for all catalog, order, and auth data. Catalog and category listings are rendered on the server; the cart, auth session, and dashboard interactions run on the client. Route-level `loading`, `error`, and `not-found` states are wired up throughout so every async view degrades gracefully.

## Features implemented

### Storefront

- **Home** — landing view with an auto-advancing image carousel (HeroSlider), a benefits bar, a **vehicle fitment selector** (brand → series → model → engine), and a featured product grid with live search, category filter, and a sort dropdown (featured / name / price ascending / price descending).
- **Product listing** (`/products`) — full catalog with **live search filtering** as you type.
- **Product detail** (`/products/[id]`) — per-product page with an "add to cart" action; unknown ids resolve to a `not-found` state.
- **Category listing** (`/categories`) — browse all categories, then view the products within each one (`/categories/[categories_id]`).
- **Shopping cart** (`/cart`) — add / remove items and update quantities, persisted to `localStorage` so it survives reloads.
- **Checkout** (`/checkout`) — turns the cart into an order against the API (requires a signed-in user).
- **About** (`/about`) — static brand page with hero image, stats, company story, core values, and a CTA banner.

### Vehicle Fitment

- A **4-step vehicle selector** on the home page lets users pick brand → series → model → engine to filter the product catalog to compatible parts.
- Fitment data is resolved per-product from the API response (`fitments` field) with a local fallback lookup (`PRODUCT_FITMENT` in `product-fitment.ts`).
- Products with no fitment data are treated as universal and hidden when a vehicle is selected; products whose fitment matches the selection are surfaced.
- Vehicle options are driven by `vehicle-data.ts` (`VEHICLE_DATA`, `CAR_BRANDS`) — currently a BMW-only hierarchy (series → models → engines).

### Authentication & account

- **Register** (`/register`) and **Login** (`/login`) — backed by the auth API, with a show/hide password field.
- **Profile** (`/profile`) — signed-in user details, with optional server-side token re-verification.
- **Role-aware UI** — admin vs. customer navigation and access, derived from the user's role.
- **Route protection** — `proxy.ts` (the Next.js proxy/middleware file) redirects unauthenticated visitors from `/dashboard/*` to `/login` with a `redirect` back-path. The `AdminGuard` component additionally blocks non-admin users inside the dashboard layout.
- Session handling: login/register go through Next.js Route Handlers (`app/api/auth/login`, `app/api/auth/register`) that set the token in an **httpOnly cookie** (server-side reads, e.g. `/api/upload`), while the token is also mirrored in `localStorage` (under `token`) so client-side calls (orders, checkout) can send `Authorization: Bearer` headers. The user object is cached in `localStorage` (under `user`) for fast client reads. `POST/DELETE /api/auth/session` can set/clear the cookie for external callers, and `/api/auth/logout` clears the session.

### Orders

- **Orders list** (`/orders`) — a signed-in user's orders (requires a bearer token).
- **Order detail** (`/orders/[order_id]`) — line items and totals for a single order.

### Admin dashboard

- **Dashboard overview** (`/dashboard`) — stats summary, guarded for admin users via `AdminGuard`.
- **Product management** — create, edit, and delete products (`/dashboard/products`, `/dashboard/products/[id]`), with image upload through the admin-only `/api/upload` route (Cloudinary).
- **Category management** — create, edit, and delete categories (`/dashboard/categories`, `/dashboard/categories/[categories_id]`).
- **Order management** — review and manage orders (`/dashboard/orders`, `/dashboard/orders/[order_id]`).

### AI Customer Service widget

- A **floating "Ask AI CS" button** (`components/CsFloat.tsx`) is pinned to the bottom-right corner of every page and opens the adaCS chat interface (`crm.adacode.ai/revo-otoshop/cs`) in a new tab.

### App Router states

- Route-level `loading.tsx`, `error.tsx`, and `not-found.tsx` handling across the catalog and detail routes.

## Technologies used

- **Next.js 16** (App Router, Turbopack) — routing, server/client components, data fetching, route-level loading/error/not-found states, and route handlers for auth and uploads.
- **React 19** — UI components and client interactivity.
- **TypeScript 5** — typed components, API clients, and shared types in `lib/types.ts`.
- **Tailwind CSS 4** — styling.
- **`lucide-react`** — icon set used across UI components.
- **`react-hot-toast`** — toast notifications for user-facing feedback (form submissions, errors).
- **`next/navigation`** — client-side routing primitives (`useRouter`, `usePathname`, `useSearchParams`, `useParams`, `notFound`, `redirect`) used across search, auth, cart, checkout, and dashboard flows.
- **Cloudinary** — server-side image upload for admin product images (via `/api/upload`, credentials kept server-only).
- **`localStorage`** — token and user cache (under `token` / `user`) and cart persistence (under `cart`).
- **`NEXT_PUBLIC_API_BASE_URL`** / **`NEXT_PUBLIC_AUTH_BASE_URL`** — public environment variables pointing the catalog and auth API clients at the backend.
- **Playwright** — end-to-end test suites (repository-root `tests/` and in-app `e2e/`).
- **Vercel** — deployment platform. The app is deployed via the Vercel Next.js integration; environment variables (`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_AUTH_BASE_URL`, and the Cloudinary secrets) are configured in the Vercel project settings.

## Getting started (run locally)

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example file and adjust the values if needed:

```bash
cp .env.example .env.local
```

| Variable                    | Description                                                 |
| --------------------------- | ----------------------------------------------------------- |
| `NEXT_PUBLIC_API_BASE_URL`  | Base URL of the catalog API (products, categories, orders). |
| `NEXT_PUBLIC_AUTH_BASE_URL` | Base URL of the auth API (login, register, profile).        |
| `CLOUDINARY_CLOUD_NAME`     | Cloudinary cloud (server-only, used by `/api/upload`).      |
| `CLOUDINARY_API_KEY`        | Cloudinary API key (server-only, used by `/api/upload`).    |
| `CLOUDINARY_API_SECRET`     | Cloudinary API secret (server-only, used by `/api/upload`). |

Both API URLs default to `https://revo-otoshop.onrender.com`. The `NEXT_PUBLIC_*` values are exposed to the browser, so they must not contain secrets; the Cloudinary variables are read only on the server.

### 3. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available scripts

| Script             | Description                                        |
| ------------------ | -------------------------------------------------- |
| `npm run dev`      | Start the development server.                      |
| `npm run build`    | Create a production build.                         |
| `npm run start`    | Serve the production build.                        |
| `npm run lint`     | Run ESLint.                                        |
| `npm run test:e2e` | Run the local `e2e/` Playwright suite (see below). |

## Running the test suites (Playwright)

There are **two** Playwright setups in this repository:

### 1. In-app suite — `module-3-cp-2/e2e/`

Configured by `module-3-cp-2/playwright.config.ts` (`testDir: './e2e'`, Chromium only). The config starts **no** web server, so run the dev server first:

```bash
# in module-3-cp-2/
npm run dev          # terminal 1
npm run test:e2e     # terminal 2 (or: npx playwright test)
```

Specs: `admin`, `auth`, `bug-condition`, `preservation`, `routing`, `shopping`.

### 2. Repository-root suite — `tests/`

Configured by the root `playwright.config.ts` (`testDir: './tests'`, Chromium + Firefox + WebKit). The config auto-starts the Next.js dev server (`module-3-cp-2`, port 3000) with `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_AUTH_BASE_URL` pointed at the **live** `https://revo-otoshop.onrender.com` backend — there is no mock API; tests depend on the live backend being reachable and on its data, so they may be flaky or require network access.

From the **repository root**:

```bash
# 1. Install Playwright browsers once
npx playwright install

# 2. Run the full suite (starts the dev server automatically)
npx playwright test

# View the HTML report after a run
npx playwright show-report
```

Useful variations:

```bash
# Run a single spec
npx playwright test tests/auth.spec.ts

# Run only one browser project
npx playwright test --project=chromium

# Run headed / in UI mode for debugging
npx playwright test --headed
npx playwright test --ui
```

Specs cover the main flows: `home`, `products`, `categories`, `cart`, `cart-stock-cap`, `checkout`, `auth`, `navigation`, `page`, `protected-routes`, and `admin-dashboard` (plus shared helpers in `tests/helpers.ts`).

## Screenshots

Screenshots of the main views live in [`docs/screenshots/`](./docs/screenshots).

### Home

![Home page](./docs/screenshots/ss-home-page.png)

### Product listing

![Product listing page](./docs/screenshots/ss-product-listing-page.png)

### Live search & filtering

![Live search and filtering](./docs/screenshots/ss-livesearch-and-filtering.png)

### Product detail

![Product detail page](./docs/screenshots/ss-product-detail-page.png)

### Category listing

![Category listing page](./docs/screenshots/ss-category-listing-page.png)

### Cart

![Cart page](./docs/screenshots/ss-cart-page.png)

### Checkout

![Checkout page](./docs/screenshots/ss-checkout-page.png)

### Orders

![Orders page](./docs/screenshots/ss-orders-page.png)

### Order detail & payment

![Order detail page](./docs/screenshots/ss-orders-detail-page.png)

![Payment](./docs/screenshots/ss-payment-orders.png)

### Register

![Register page](./docs/screenshots/ss-register-page.png)

### Login

![Login page](./docs/screenshots/ss-login-page.png)

### Admin dashboard

![Admin dashboard page](./docs/screenshots/ss-admin-dashboard-page.png)

### Loading, error & not-found states

![Loading state](./docs/screenshots/ss-loading-page.png)

![Error state](./docs/screenshots/ss-error-page.png)

![Not found](./docs/screenshots/ss-not-found-page.png)

## Project structure

```
app/
  page.tsx            Home (HeroSlider carousel, vehicle selector, product grid)
  layout.tsx          Root layout (CartProvider, Header, Footer)
  api/
    auth/
      login/route.ts      Sets httpOnly token cookie (login)
      register/route.ts   Sets httpOnly token cookie (register)
      logout/route.ts     Clears the session
      session/route.ts    POST/DELETE — set/clear token cookie for external callers
    upload/route.ts       Admin-only Cloudinary image upload
  about/              Static about page
  products/           Product list + [id] detail
  categories/         Category list + [categories_id] detail
  cart/               Shopping cart
  checkout/           Checkout (cart -> order)
  orders/             Orders list + [order_id] detail (requires auth)
  profile/            Signed-in user profile
  (auth)/             Auth route group — excluded from URL, pages at /login and /register
    login/            Login page
    register/         Register page
  dashboard/          Admin area (shared layout, AdminGuard)
    products/         Product CRUD + [id] edit
    categories/       Category CRUD + [categories_id] edit
    orders/           Order management + [order_id] detail
proxy.ts             Route guard (Next.js proxy/middleware) — redirects unauthenticated /dashboard/* to /login
components/
  layout/             Header, Footer, AppShell, DashboardShell, MobileBottomNav
  ui/                 ProductCard, ProductGrid, HeroSlider, PasswordInput,
                      ErrorState, Card, Field
  dashboard/          AddProductForm, EditProductForm, DeleteProductForm,
                      AddCategoryForm, EditCategoryForm, DeleteCategoryForm,
                      ImageUpload, DescriptionModal, ProductEditSection
  AdminGuard.tsx      Role guard — redirects non-admins to home
  CsFloat.tsx         Floating AI CS button — opens adaCS chat in a new tab
context/
  CartContext.tsx     CartContext, CartProvider, CartItem
hooks/
  useAuth.ts          Authentication hook
  useCart.ts          Cart hook
lib/
  api.ts              API client (getProducts, getCategories, orders, admin writes)
  auth.ts             Auth utilities (login, register, getMe)
  types.ts            Shared TypeScript types
  product-fitment.ts  Fitment matching logic
  vehicle-data.ts     BMW vehicle hierarchy (brands -> series -> models -> engines)
  orderForm.ts        Order form types, validation, field configs
e2e/                  Local Playwright suite (run with `npm run test:e2e`)
  bug-condition.spec.ts   Exploration tests (R3, R6, R8, A1, A7, A10, F8)
  preservation.spec.ts    Preservation tests (3.1-3.8)
  routing.spec.ts         Auth routes, titles, live search
  auth.spec.ts            Authentication flows
  admin.spec.ts           Admin dashboard flows
  shopping.spec.ts        Shopping flows
tests/ (repo root)    Main Playwright suite — see "Running the test suites"
playwright.config.ts  In-app e2e config (testDir ./e2e, Chromium)
```

## API notes

- The catalog API returns wrapped responses (`{ products: [...] }`, `{ product: {...} }`, etc.). `lib/api.ts` unwraps these and maps fields such as `image_url` → `imageUrl` and `category_name` → `category`, and converts the string `price` into a number. API failures throw an `ApiError` carrying the HTTP status.
- The `/orders` endpoint requires authentication (`Authorization: Bearer <token>`). Without a valid token the orders page surfaces an error state. Log in first to obtain a token.
- Order creation goes through `createOrder(...)`, and the admin dashboard uses `getAdminOrders(...)` and `getDashboardStats(...)`, all of which require a bearer token.
- Authentication lives in `lib/auth.ts` (`register`, `login`, `getMe`) and `hooks/useAuth.ts`. Login and register pages call the Next.js route handlers, which set an **httpOnly `token` cookie** and return the token to the client; the client mirrors the token and user in `localStorage` (keys `token` and `user`) so client-side API calls can attach bearer headers. Passing `useAuth(true)` re-verifies the token against `/me` and logs out on a 401. Admin-only UI is gated by `isAdmin` (derived from `user.role === "admin"`) plus the `AdminGuard` component and the `proxy.ts` route guard.
- The cart is entirely client-side. `context/CartContext.tsx` exposes a `CartProvider` (wired up in the root layout) and `hooks/useCart.ts` provides the `useCart()` hook, persisting the cart to `localStorage` under the `cart` key so it survives reloads.
- Product images: admin forms upload through `POST /api/upload`, which authenticates via the httpOnly cookie (or bearer header), requires the admin role, and uploads to Cloudinary using server-only credentials.
- Product fitment data comes from the API's `fitments` field on each product. `lib/product-fitment.ts` normalizes this data and provides a local SKU-based fallback (`PRODUCT_FITMENT`) for products whose API response lacks fitment entries. `lib/vehicle-data.ts` holds the full vehicle hierarchy (brands → series → models → engines) used by the home page selector.

## Deploy on Vercel

The app is deployed on Vercel and live at **[https://revo-otoshop.vercel.app](https://revo-otoshop.vercel.app)**.

It is deployed via the [Vercel Platform](https://vercel.com/new) Next.js integration. Remember to set `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_AUTH_BASE_URL`, and the `CLOUDINARY_*` secrets in the project's environment variables.

See the [Next.js deployment docs](https://nextjs.org/docs/app/building-your-application/deploying) for details.
