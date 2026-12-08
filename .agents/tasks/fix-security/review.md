# Server-side auth guard, HttpOnly cookie, and dependency upgrade

Three security fixes applied to `module-3-cp-2`: middleware now gates `/dashboard/*` server-side using an HttpOnly cookie, the cookie itself is set through new Next.js Route Handlers (eliminating the original `document.cookie` JS write), and the logout path now clears that cookie server-side. Next.js was bumped from 16.4.3 to 16.5.1 and `.env.local` was added to the repo-root `.gitignore`. A fourth commit refined the first pass by removing an Authorization-header bypass in the middleware, upgrading the cookie to `SameSite=Strict`, and moving cookie creation fully into the Route Handlers.

**Watch for:**

- Token still written to `localStorage` after login/register and after server token verification — a stale `SECURITY NOTE` comment inside `useAuth.ts` acknowledges this but the fix was not applied. **(confirmed)**
- `SameSite=Strict` on the logout cookie differs from nothing on the login cookie (both are `Strict` now — consistent). No expiry is set on the login cookie, so it lives for the browser session only. **(confirmed, informational)**
- The root `.gitignore` now adds only `.env.local`; the module-level `.gitignore` already covers all `.env*` via a glob — the new entry is narrower and redundant but harmless. **(confirmed)**

**Verdict**: NEEDS_CHANGES

---

## High-level view

The middleware correctly gates `/dashboard/:path*` by reading the `token` cookie and redirecting to `/login?redirect=<path>` when it's absent. The last commit removed an Authorization-header fallback that would have let a request bypass the cookie check by supplying a Bearer header directly — that removal is the right call.

The cookie is now set server-side by three new Route Handlers (`/api/auth/login`, `/api/auth/register`, `/api/auth/logout`) with `httpOnly: true`, `sameSite: 'strict'`, and `secure` gated to production. This correctly replaces the previous `document.cookie` writes in client components, which set a JS-readable cookie with no `HttpOnly` flag. The logout handler clears the cookie with `maxAge: 0`.

The token is still duplicated into `localStorage` immediately after the Route Handler returns. The middleware reads only the cookie, so the localStorage copy has no functional role in route protection — but it remains available to any JavaScript on the page, including third-party scripts. `useAuth.ts` contains a `// SECURITY NOTE: Token stored in localStorage is accessible to JS and vulnerable to XSS` comment at line 107, acknowledging that this was a known gap, but the fix was not applied in this PR.

Next.js 16.5.1 is pinned with a caret (`^16.5.1`) in both `package.json` and `package-lock.json`. The caret allows minor bumps during installs on new machines, which could drift from the locked version. For a security-motivated upgrade, an exact pin (`16.5.1`) is safer.

---

<details>
<summary>Issues (2)</summary>

1. **Token still in localStorage post-login** — `login/page.tsx` and `register/page.tsx` both call `localStorage.setItem("token", result.token)` immediately after the Route Handler sets the HttpOnly cookie. `useAuth.ts` reads the token from localStorage on startup and passes it in API calls. This keeps the token exposed to XSS even though the middleware protection is now cookie-based. Remove the `localStorage.setItem("token", ...)` calls in the login and register pages, update `useAuth` to drop the localStorage token reads, and remove the stale SECURITY NOTE / TODO comment at line 107 of `useAuth.ts`.

2. **Caret version pin on Next.js upgrade** — `package.json` uses `"next": "^16.5.1"`, which allows the installed version to float to any future `16.x` release. For a security-motivated upgrade the intent is to lock to a known-good version; use an exact pin (`"next": "16.5.1"`) so a fresh `npm install` on a new machine or in CI cannot silently install a different version.

</details>

<details>
<summary>Details</summary>

### localStorage token exposure after HttpOnly cookie is set

After the Route Handlers set the HttpOnly cookie, both `login/page.tsx` (line ~52) and `register/page.tsx` (line ~65) immediately call `localStorage.setItem("token", result.token)`. `useAuth.ts` reads the token back from localStorage in `readStoredToken()` and uses it as the `Authorization` header in `getMe()` calls. The `SECURITY NOTE` comment at line 107 of `useAuth.ts` explicitly says this is a known XSS exposure that should be replaced with HttpOnly cookies — but this PR set up the cookie infrastructure without removing the localStorage path.

The practical impact is that the middleware now correctly enforces the HttpOnly cookie for navigation, but the token is still accessible to `document.getElementById`, `eval`, or any injected script via `localStorage.getItem("token")`. The two halves of the fix were applied; the third — removing the localStorage writes and updating `useAuth` to work cookie-only — was not.

### Authorization-header bypass removed from middleware

The first commit of this branch added the middleware with a fallback: `request.cookies.get('token')?.value || request.headers.get('Authorization')?.replace('Bearer ', '')`. The last commit removed the Authorization-header arm. The original form would have let any client pass a Bearer token in a header to bypass the cookie requirement — a meaningful bypass risk since the middleware is the sole server-side guard. The cleaned version reads only `request.cookies.get('token')?.value`, which is correct.

### Cookie settings consistency

All three Route Handlers (`login`, `register`, `logout`) set `httpOnly: true`, `sameSite: 'strict'`, `secure: process.env.NODE_ENV === 'production'`, `path: '/'`. The login and register cookies carry no explicit `maxAge`, so they expire with the browser session. The logout handler uses `maxAge: 0` to expire the cookie immediately. These are consistent and reasonable.

### Next.js version pin

`package.json` changed from `"next": "16.4.3"` (exact) to `"next": "^16.5.1"` (caret). The `package-lock.json` currently resolves to `16.5.1`, so the installed version is correct today. The caret means a future `npm install` on a clean environment could install `16.6.x` or later without any visible change to `package.json`. For a dependency bump driven by a security audit, an exact pin is the safer choice.

### .gitignore coverage

The repo root `.gitignore` previously had no env-file exclusion. The new commit adds `.env.local` specifically. The module-level `module-3-cp-2/.gitignore` already excludes `.env*` via a glob (which covers `.env.local`, `.env.production`, etc.), so `.env.local` at the module level was already protected. The root-level addition is narrower — it covers only `.env.local` rather than all `.env*` files at the repo root. This is not a regression but it leaves `.env.production.local`, `.env.development.local`, etc. exposed at the root level if they were ever created there.

</details>

---

<details>
<summary>File map</summary>

- `.gitignore` — adds `.env.local` exclusion to repo root
- `module-3-cp-2/middleware.ts` — new middleware gating `/dashboard/:path*` by cookie presence; Authorization-header fallback removed in final commit
- `module-3-cp-2/app/api/auth/login/route.ts` — new Route Handler; proxies to `lib/auth.login`, sets HttpOnly cookie
- `module-3-cp-2/app/api/auth/register/route.ts` — new Route Handler; proxies to `lib/auth.register`, sets HttpOnly cookie
- `module-3-cp-2/app/api/auth/logout/route.ts` — new Route Handler; clears HttpOnly cookie with `maxAge: 0`
- `module-3-cp-2/app/(auth)/login/page.tsx` — calls `/api/auth/login` instead of `lib/auth.login` directly; removes `document.cookie` write
- `module-3-cp-2/app/(auth)/register/page.tsx` — calls `/api/auth/register` instead of `lib/auth.register` directly; removes `document.cookie` write
- `module-3-cp-2/hooks/useAuth.ts` — logout now calls `/api/auth/logout`; removes `document.cookie` clear
- `module-3-cp-2/package.json` — `next` bumped from `16.4.3` to `^16.5.1`
- `module-3-cp-2/package-lock.json` — lockfile regenerated for Next.js 16.5.1 and updated `@img/sharp-*` dependencies

Full diff: `git -C "c:\Users\aldid\Documents\module-3-aldidws\modul-3-aldidws\.worktrees\fix-security" diff main...HEAD`

</details>
