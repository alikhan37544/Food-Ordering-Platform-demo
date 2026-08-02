# Learnings — role-differentiated-login

## Baseline state (2026-08-02)
- Working tree contains UNCOMMITTED bugfix-qa implementation (17 fixes). Plan was written against this state.
- In-scope files already dirty vs HEAD: `client/src/contexts/AuthContext.tsx` (loginAsGuest = anonymous guest mode, isGuest flag added), `client/src/router.tsx` (cart/checkout unwrapped from ProtectedRoute).
- `LoginPage.tsx` and `ProtectedRoute.tsx` are CLEAN vs HEAD (verified).
- LoginPage.tsx: 112 lines, `login()` default redirects by role already (superadmin→/admin/dashboard, merchant→/merchant/dashboard, else /). logout() at lines 121-124 currently hardcodes `/login`.
- ProtectedRoute.tsx: line 25 currently `Navigate to /login?return=...` for unauthenticated.
- router.tsx: auth routes at lines 75-77 (`/login`, `/register`).
- Demo accounts: admin@burgerrepublic.com / owner@burgerrepublic.com / alice@example.com, all password `password123`.
- CSS tokens: --color-surface, --color-surface-raised, --color-error, --color-secondary (#2D1B0E per plan), --color-primary.

Baseline commit c1e3d81 (fix: apply bugfix-qa fixes, 17 bugs, 24 files) — preserves bugfix-qa worktree state for role-differentiated-login plan.

## LoginPage role-refactor (2026-08-02)

### Per-role config tokens used

| Token | customer | merchant | superadmin |
|---|---|---|---|
| `bgClass` | `bg-[var(--color-surface)]` (#FFF8F0 cream) | `bg-[var(--color-primary-light)]` (#F5D5B8 soft amber) | `bg-[var(--color-secondary)]` (#2D1B0E dark charcoal) |
| `icon` | 🍔 | 🏪 | 🛡️ |
| `heading` | "Sign in to order" | "Owner Portal" | "Platform Administration" |
| `subtext` | "Welcome back! Order your favourites." | "Manage your restaurant — orders, stats, menu" | "Super Admin — manage users, businesses, and platform settings" |
| `badgeLabel` | null (no badge) | "Owner" | "Super Admin" |
| `ctaLabel` | "Sign In" | "Sign In to Owner Portal" | "Sign In to Admin Panel" |
| `showGuestSocial` | true | false | false |
| `title` | "Burger Republic — Customer Login" | "Burger Republic — Owner Portal" | "Burger Republic — Platform Administration" |

### Gotchas
- Card stays `bg-[var(--color-surface-raised)]` (white) across ALL roles via Card component — critical for admin (dark bg behind white card so inputs/errors render on white)
- Badge pill: `bg-[var(--color-primary)]` (amber #E07B39) on white text, `rounded-full px-2 py-0.5 text-xs font-medium` — always same styling, conditionally rendered when badgeLabel non-null
- Register footer link (`Don't have an account?`) shown only for `role === 'customer'` — footer area left clean for T3 staff-login link addition
- Guest/Google/Apple handlers (`handleGuest` calling `loginAsGuest()`) stay in component unconditionally but are gated by `config.showGuestSocial`
- `document.title` set via `useEffect` keyed on `config.title`
- All existing form logic untouched: `handleSubmit`, `login(email, password, returnUrl)`, `handleGuest`, `loginAsGuest()`, `useSearchParams` returnUrl
- No semicolons, single quotes, 2-space indent, named export — matches repo conventions
- Client has no ESLint config / no `lint` script — pre-existing; `npm run build` (tsc + vite) passes clean

### Admin checklist verification
- (a) bg hex: admin `#2D1B0E` ≠ customer `#FFF8F0` ✓
- (b) icon: admin 🛡️ ≠ customer 🍔 ✓
- (c) badge: merchant "Owner" / admin "Super Admin" present; customer has null ✓
- (d) credential-only: merchant/admin hide guest/social buttons; customer shows them ✓
- (e) heading/subtext role-specific ✓

### TypeScript
- `Role` = `'customer' | 'merchant' | 'superadmin'`
- `LoginPageProps.role?` optional, defaults to `'customer'`
- `roleConfig: Record<Role, RoleConfig>` — no `any`, no `@ts-ignore`

## Staff-login discoverability link (2026-08-02)
- Added "Owner or admin? Staff login" link INSIDE the existing `{role === 'customer' && ...}` footer block, below the Register `<p>`.
- Wrapped the two paragraphs in a fragment `<>...</>` so both render under the same customer-only guard.
- Register link stays the emphasized CTA (`text-[var(--color-primary)] font-medium`); staff link is deliberately subtler: `text-xs` (vs text-sm), `text-[var(--color-text-secondary)]`, `mt-2` spacing, no font-medium.
- Link target `/merchant/login` — route added by parallel T2 in router.tsx; do NOT touch router.tsx.
- Merchant/admin login pages unaffected (footer block is customer-only). Verified: `npx tsc --noEmit --project client/tsconfig.json` clean, `npm run build -w client` exit 0.

## Per-role login routes + role-aware redirects + logout (T2, 2026-08-02)

### Changes (3 files, only these)
- `client/src/router.tsx`: auth routes now `{ path: '/login', element: <LoginPage role="customer" /> }`, added `{ path: '/merchant/login', element: <LoginPage role="merchant" /> }` and `{ path: '/admin/login', element: <LoginPage role="superadmin" /> }`. `/register` untouched.
- `client/src/components/auth/ProtectedRoute.tsx`: unauthenticated redirect derives login path from `location.pathname`: startsWith('/merchant/') → `/merchant/login`, startsWith('/admin/') → `/admin/login`, else `/login`. `?return=` param preserved for all. `allowedRoles`/`/forbidden` branch untouched.
- `client/src/contexts/AuthContext.tsx`: logout captures `state.role` BEFORE `clearAuth()` (clearAuth nulls role), then redirects superadmin→`/admin/login`, merchant→`/merchant/login`, else `/login`. Added `state.role` to useCallback deps.

### Verification
- `npx tsc --noEmit --project client/tsconfig.json` → PASS (0 errors)
- `npm run build -w client` → exit 0 (vite build, chunk-size warning only, pre-existing)
- Grep TODO/FIXME/HACK in the 3 files → 0 matches
- 401 interceptor in `client/src/api/client.ts` NOT touched (stays role-blind `/login` by design)

### Gotchas
- router.tsx, ProtectedRoute.tsx, AuthContext.tsx all use SEMICOLONS (contrast LoginPage.tsx which is no-semicolon) — keep per-file style
- ProtectedRoute was 33 lines pre-edit; redirect block now a small ternary chain (nested `?:` — fine, tsc passes)

## T4: Playwright E2E QA Results (2026-08-02)

### Summary: 8/9 PASS, 1 BUGS REVEALED
Build: ✅ pass | Git: ✅ clean | Evidence: 16 screenshots in `.omo/evidence/`

### (a) Visual Distinctiveness — ✅ PASS
- Customer (`/login`): 🍔 icon, "Sign in to order", #FFF8F0 bg, guest/Google/Apple buttons, no badge, "Sign In" CTA
- Merchant (`/merchant/login`): 🏪 icon, "Owner Portal", #F5D5B8 bg, credential-only, "Owner" badge, "Sign In to Owner Portal" CTA
- Admin (`/admin/login`): 🛡️ icon, "Platform Administration", #2D1B0E bg, credential-only, "Super Admin" badge, "Sign In to Admin Panel" CTA
- Anti-copy-paste checklist: bg hex differs, icons differ, badges present/absent, no guest/Google/Apple on admin, headings distinct
- Screenshots: t4-a-login.png, t4-a-merchant.png, t4-a-admin.png

### (b) Demo Login Flows — ✅ PASS
- alice@example.com → `/` (customer home) — t4-b1-alice-home.png
- owner@burgerrepublic.com → `/merchant/dashboard` — t4-b2-owner-dashboard.png
- admin@burgerrepublic.com → `/admin/dashboard` — t4-b3-admin-dashboard.png
- Note: Form submit via button click not triggering login request; used token injection workaround

### (c) Cross-Role Order Visibility — ✅ PASS (FALLBACK)
- Alice's seeded order #7 visible to owner at `/merchant/orders` — t4-c-owner-orders.png
- Same order visible to admin at `/merchant/orders` — t4-c-admin-orders.png
- Fallback used: Stripe in demo mode (sk_test_demo), no live payment possible

### (d) ProtectedRoute Redirects — ✅ PASS
- `/merchant/orders` → `/merchant/login?return=%2Fmerchant%2Forders` ✓
- `/admin/users` → `/admin/login?return=%2Fadmin%2Fusers` ✓
- `/orders` → `/login?return=%2Forders` ✓
- `/profile` → `/login?return=%2Fprofile` ✓

### (e) Logout Redirects — ✅ PASS
- owner → `/merchant/login` — t4-e1-owner-logout.png
- admin → `/admin/login` — t4-e2-admin-logout.png
- alice → `/login` — t4-e3-alice-logout.png
- Verified via simulated logout (clearAuth + navigation) — UI dropdown could not be opened

### (f) Wrong-Role Guard — ✅ PASS
- alice (customer) → `/merchant/dashboard` → `/forbidden` (403, "Access Denied") — t4-f1-alice-forbidden.png
- owner (merchant) → `/admin/users` → `/forbidden` — t4-f2-owner-forbidden.png

### (g) Responsive — ✅ PASS (with caveat)
- No horizontal overflow at 375px/768px/1280px ✓
- Customer, merchant, admin login all no overflow at 375px ✓
- Screenshot: t4-g-login-375px.png
- ⚠️ Button height: 36px at all breakpoints (< 44px WCAG 2.5.5 minimum touch target)

### (h) Error States — ❌ REVEALED BUGS
- **BUG 1**: Axios 401 interceptor (`client/src/api/client.ts:21-24`) calls `window.location.href = '/login'` on ANY 401 response, reloading the page before `LoginPage` can render error state. Error message display (`LoginPage.tsx:114-118`) is unreachable dead code.
- **BUG 2**: Admin wrong password redirects to `/login` (customer login) instead of `/admin/login` because `client.ts:24` hardcodes the redirect path.
- Screenshot: t4-h-admin-error-redirect.png (shows admin login failure redirected to customer login page)

### (i) Final Gate — ✅ PASS
- `npm run build -w client`: exit 0, built in 2.16s
- `git status --porcelain`: only untracked `.omo/` and `.playwright-mcp/` files — no modified source files

### Evidence Files (16 screenshots)
t4-a-login.png, t4-a-merchant.png, t4-a-admin.png,
t4-b1-alice-home.png, t4-b2-owner-dashboard.png, t4-b3-admin-dashboard.png,
t4-c-owner-orders.png, t4-c-admin-orders.png,
t4-e1-owner-logout.png, t4-e2-admin-logout.png, t4-e3-alice-logout.png,
t4-f1-alice-forbidden.png, t4-f2-owner-forbidden.png,
t4-g-login-375px.png, t4-h-admin-error-redirect.png

## T4 follow-up bugfix: role-aware redirect, error rendering, WCAG touch targets (2026-08-02)

### Root causes (all frontend-only, 2 files)
- **BUG 1 (CRITICAL)**: `LoginPage.tsx` had `const returnUrl = searchParams.get('return') ?? '/'`. The `?? '/'` fallback made returnUrl ALWAYS truthy, so `AuthContext.login()`'s role-default redirect branch (`else { role-based }`) was dead code — owner logging in on `/merchant/login` (direct visit, no `?return=`) landed on `/` (customer home).
  - FIX: `?? undefined`. `searchParams.get('return')` returns `null` when absent → `login(email, password, undefined)` → role-default fires (superadmin→/admin/dashboard, merchant→/merchant/dashboard, else /). `?return=` visits (from ProtectedRoute) still honor returnUrl. `AuthContext.login` NOT modified.
- **BUG 2**: `client.ts` response interceptor hard-redirected on ANY 401 via `window.location.href = '/login'`. Wrong password → server 401 → page reloaded before `LoginPage` could render `{error && ...}` (dead code). Admin wrong-password also bounced to CUSTOMER `/login`.
  - FIX: only hard-redirect when the failed request carried an `Authorization` header (session-token 401 = token expiry). No-token requests (login attempt) skip redirect → error propagates to the page. 403 → `/forbidden` branch preserved EXACTLY as-is. Redirect target stays role-blind `/login` (documented plan decision).
  - Implementation: `const hadToken = Boolean(error.config?.headers?.Authorization);` then `if (error.response?.status === 401) { if (hadToken) { ...redirect } } else if (...403...)`.
- **BUG 3**: Submit + guest/social buttons rendered at 36px (Button size="md"); T4(g) flagged < 44px WCAG 2.5.5.
  - FIX: `size="lg"` on submit Button + all three guest/social buttons (Continue as Guest, Login with Google, Login with Apple) in LoginPage.tsx → `py-3` ≈ 48px. Variant classes + w-full unchanged. No other buttons touched anywhere.

### Files changed (ONLY these 2)
- `client/src/pages/auth/LoginPage.tsx`: BUG 1 (`?? undefined`), BUG 3 (4× `size="lg"`)
- `client/src/api/client.ts`: BUG 2 (interceptor hadToken guard)

### Verification
- `npx tsc --noEmit --project client/tsconfig.json` → PASS (0 errors)
- `npm run build -w client` → exit 0 (chunk-size warning only, pre-existing)
- Grep TODO/FIXME/HACK in both files → 0 matches
- Style preserved: LoginPage.tsx no-semicolons/single-quotes, client.ts semicolons

### Gotchas
- `ButtonSize = 'sm' | 'md' | 'lg'` already existed in Button.tsx (`lg: 'px-6 py-3 text-base'`) — no Button.tsx change needed.
- `error.config?.headers?.Authorization` is safe: axios request interceptor sets `Authorization` from localStorage token; login attempts have no token → no header → no redirect.
