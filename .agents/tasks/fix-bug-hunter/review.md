# Five bug-hunter findings resolved in Next.js 15 app

All five findings from the bug-hunter scan are addressed in a single commit (`e64e7bb`). The changes close a completely unauthenticated upload endpoint, fix a broken cart stock cap, tighten a loose session-storage type guard, remove a dead API function, and strip an inert SSR guard from an admin panel. The build passes TypeScript clean with 24 pages generated per the commit.

**Watch for:** The upload route's auth check catches the most critical gap, but the `getMe` call result is used unvalidated — `user.role` is trusted as-received from the backend without asserting it matches a known role string before the `!== "admin"` check (likely, see below). The `AdminProductActions` hydration guard removal is correct in isolation but still exposes a flash-of-admin-UI risk on slow loads — worth noting even though it's pre-existing behavior now slightly more visible (possible).

**Verdict**: APPROVED

---

## High-level view

The upload route now gates every request behind a `getMe` token verification and an explicit admin role check. The token flows from `useAuth()` through `AddProductForm`/`EditProductForm` down to `ImageUpload` as a required prop, so the Authorization header is always present for authenticated admin sessions.

The cart stock cap bug was a one-line omission: `addItem` was called without the `stock` field, so `CartContext` never received the ceiling it needed to enforce the cap or disable the `+` button. Passing `stock` now closes that gap.

The `readStoredUser` type guard previously accepted any object with `role` and `email` keys regardless of role value. The `VALID_ROLES` set now rejects arbitrary strings, so a tampered localStorage entry with `role: "superuser"` no longer produces a truthy `isAdmin`.

The dead `uploadProductImage` function (57 lines) is gone. It targeted a backend endpoint the upload UI never called; removing it eliminates a misleading surface area.

`AdminProductActions` dropped a `useState(() => typeof window !== "undefined")` initializer that was always `true` on the client and therefore never guarded anything. The `!isAdmin` check alone is the correct gate.

---

<details>
<summary>Issues (2)</summary>

1. **`user.role` unchecked after `getMe` in upload route** — The route receives `user` from `getMe()` and immediately checks `user.role !== "admin"` without asserting the role is a known value. If the backend returns an unexpected role string the check still executes correctly (it'll fall into the 403 path), but there's no defense if `getMe` ever returns a shape where `role` is missing or non-string — the comparison silently evaluates to `true` and returns 403 rather than 401, which may mask token validation failures. Consider asserting `typeof user.role === "string"` before the role comparison.
2. **`token ?? ""` passes empty string on unauthenticated upload attempt** — Both form call sites pass `token ?? ""` to `ImageUpload`. When a session is in `loading` state or the token hasn't hydrated yet, an empty string is sent, which the route rejects with 401. The error surfaces as a generic upload failure message rather than a "please log in" prompt. This is a UX gap, not a security one — the route correctly rejects it — but users could see a confusing error. Consider disabling the upload widget while `status === "loading"` or when `token` is null.

</details>

---

<details>
<summary>Details</summary>

## Admin auth gate on `/api/upload`

The route follows a fail-closed pattern: missing or non-Bearer Authorization → 401, `getMe` throws → 401, role is not `admin` → 403, all before `formData` is read.

One gap (likely): `getMe` returns `Promise<User>` typed as `UserRole = 'admin' | 'customer'`, but at runtime there's no assertion between the `getMe` result and the `user.role !== "admin"` comparison. A backend response with a missing or non-string role field would produce `undefined !== "admin"` → `true` → 403 rather than 401, masking token validation failures as authorization failures. Adding `typeof user.role === "string"` before the role check would surface these correctly.

## Token propagation to `ImageUpload`

`token` is a required prop on `ImageUploadProps`, so missing call sites fail at compile time. Both forms already called `useAuth()`, so the token was available; the diff wires it through. The `?? ""` fallback means a null token (pre-hydration or unauthenticated) sends an empty Bearer string. The route rejects this with 401, but `ImageUpload` surfaces that as a generic upload error rather than a "please log in" prompt. Disabling the widget while `status === "loading"` or `token` is null would surface the real state to the user.

## Cart stock cap via `addItem`

What was broken was the cart-level cap: `CartContext.addItem` uses the `stock` field on the item it receives to enforce a ceiling across cart operations. Without `stock`, the context had no ceiling, and adding the same product from different entry points could exceed available stock. The UI `disabled` prop worked locally because `stock` was in component scope, but that didn't protect the cart state.

## `readStoredUser` role membership check

The old guard checked `"role" in parsed` — present but any value. An attacker who could write to localStorage (e.g. via XSS) could store `{"role": "admin", "email": "x@x.com"}` and get a valid-looking user from `readStoredUser` with `isAdmin: true`. The `VALID_ROLES` set doesn't block that specific attack since "admin" is in the set, but the existing comment in `useAuth` already flags localStorage as XSS-vulnerable and marks HttpOnly cookies as the proper fix. The new check meaningfully raises the bar against arbitrary role strings and makes the guard's intent explicit.

## Removal of dead upload function

`uploadProductImage` targeted a different backend endpoint (`/upload/product-image` via `API_BASE_URL`) with a different form field name (`image` vs `file`) and was never called. `ImageUpload` always fetched `/api/upload` directly. A future developer following the now-removed function would have hit an endpoint with no guaranteed auth enforcement.

## `AdminProductActions` hydration guard

The removed `useState(() => typeof window !== "undefined")` initializer always evaluates to `true` on the client and therefore never guarded anything. The `!isAdmin` check alone is the correct gate. `isAdmin` starts `false` during the `loading` auth state and flips once `useAuth` reads localStorage, so there is still a brief flash where admin controls are hidden — that's correct behavior.

</details>

---

<details>
<summary>Files changed</summary>

| File                                         | What changed                                                                                  |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `app/api/upload/route.ts`                    | Added Bearer token extraction, `getMe` verification, and admin role check before upload logic |
| `app/products/[id]/AdminProductActions.tsx`  | Removed `useState`/`mounted` guard; kept `!isAdmin` check                                     |
| `app/products/[id]/ProductDetailActions.tsx` | Added `stock` field to `addItem` payload                                                      |
| `components/dashboard/AddProductForm.tsx`    | Passes `token ?? ""` to `<ImageUpload>`                                                       |
| `components/dashboard/EditProductForm.tsx`   | Passes `token ?? ""` to `<ImageUpload>`                                                       |
| `components/dashboard/ImageUpload.tsx`       | Added required `token` prop; sends `Authorization` header                                     |
| `hooks/useAuth.ts`                           | Added `VALID_ROLES` set and membership check in `readStoredUser`                              |
| `lib/api.ts`                                 | Removed dead `uploadProductImage` function and `UploadImageResult` interface                  |

Full diff: `git -C .worktrees/fix-bug-hunter diff main...HEAD`

</details>
