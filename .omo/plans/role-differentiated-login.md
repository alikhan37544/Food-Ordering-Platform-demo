# role-differentiated-login - Work Plan

## TL;DR (For humans)
<!-- Fill this LAST, after the detailed plan below is written, so it summarizes the REAL plan. -->
<!-- Plain English for a non-engineer: NO file paths, NO todo numbers, NO wave/agent/tool names. -->

**What you'll get:** Three visually distinct login pages, each clearly communicating who it's for: customers see a warm, food-focused screen to sign in and order; owners see a business-operations portal for managing orders, menu, and stats; admins see a dark, professional platform-administration screen for user management. Each audience gets its own URL and its own look — no more identical login doors.

**Why this approach:** The single login page is the root cause — all three audiences render the same component with the same burger emoji and "Welcome Back" copy. The fix keeps the same underlying login logic but wraps it in per-role visual identities that match the dashboards already behind them: the warm cream customer layout, the amber "Merchant Panel" sidebar, and the dark "Super Admin" header. No backend work needed — it's a visual reorganization of what already exists.

**What it will NOT do:** It will not change any server code, add new features, modify existing dashboards or layouts, add new dependencies, or change how orders, roles, or permissions work. The register page stays customer-only. Guest checkout and social login stay customer-only.

**Effort:** Short — 4 tasks, frontend-only (small scope, surface-level visual + routing changes)
**Risk:** Low — zero backend changes, no auth-rule changes, no schema changes. Worst case: visual regression on the existing `/login` page, caught by Playwright QA.
**Decisions to sanity-check:** Three separate login URLs (`/login`, `/merchant/login`, `/admin/login`); full per-role visual theming (colors, icon, badge, copy); admin login must pass an objective "not a copy-paste" checklist (different background hex, different icon, badge present, credential-only form, different heading). A discreet "Staff login" link on the customer card footer connects owners and admins to their portals.

Your next move: `$start-work role-differentiated-login` to begin execution, or ask for the dual high-accuracy review first. Full execution detail follows below.

---

> TL;DR (machine): Short, Low risk — refactor single LoginPage into 3 role-aware login screens with per-role theming, separate routes, role-aware redirects, and Playwright E2E QA (4 todos, frontend-only, zero backend changes)

## Scope
### Must have
- Role-aware `LoginPage` component driven by `role` prop (`customer | merchant | superadmin`) with per-role visual theme, badge, icon, heading, and purpose-communicating copy.
- Three routes: `/login` (customer), `/merchant/login` (owner), `/admin/login` (superadmin). `/login` kept for backward compatibility.
- Customer login: warm cream + burger brand, 🍔 icon, "Sign in to order" / food-ordering messaging, guest + Google + Apple buttons present.
- Merchant login: amber/rustic theme, storefront icon, "Owner Portal / Manage your restaurant", capability messaging (orders, stats, menu), "Owner" badge, credential-only (no guest/social buttons).
- Admin login: dark charcoal theme (matching existing `AdminLayout` dark header), shield icon, "Platform Administration / Super Admin", user-management messaging highlighted, "Super Admin" badge, credential-only. Must NOT visually copy-paste the customer login.
- Role-aware redirects: `ProtectedRoute` sends unauthenticated users to the role-appropriate login URL based on route prefix (`/merchant/* → /merchant/login`, `/admin/* → /admin/login`).
- Role-aware logout: `AuthContext.logout` redirects to the user's own role login.
- Staff-login discoverability: a discreet "Owner or admin? Staff login" link on the customer login card footer (only visible on customer role).
- Cross-role order visibility preserved and verified: customer-placed orders appear in merchant and admin order lists. Verification navigates existing dashboard pages for QA purposes only; no dashboard code changes.
- Prominent role entrypoint for merchant: the `/merchant/login` page serves as the visual "way to go over there" — a visually distinct login that communicates business-operations purpose.
- Page title per route: each login route sets `<title>`: "Burger Republic — Customer Login", "Burger Republic — Owner Portal", "Burger Republic — Platform Administration".
- WCAG AA contrast on admin dark theme: text/placeholder/border meet ≥4.5:1 contrast ratio, reusing `AdminLayout`'s established `--color-secondary` and surface token patterns.
- Responsive: all three login pages render correctly at 375px, 768px, 1280px viewport widths (existing Tailwind responsive classes sufficient; verify in QA).
- Error states: error messages render readably on all three themes (contrast and discoverability standard).
- 401 interceptor stays role-blind: `api/client.ts` redirects to `/login` (customer) because the API client runs outside React context and cannot determine the user's role at token-expiry time. Deliberate decision; documented.
- All existing role-guard behavior (wrong-role → `/forbidden`) preserved.
- Existing demo accounts work: `admin@burgerrepublic.com` (superadmin), `owner@burgerrepublic.com` (merchant), `alice@example.com` (customer).

### Must NOT have (guardrails, anti-slop, scope boundaries)
- NO server changes: no auth routes, role logic, JWT, seed, or schema edits.
- NO new NPM dependencies.
- NO changes to dashboards, layouts (`MerchantLayout`, `AdminLayout`, `CustomerLayout`), sidebars, or Navbar. QA navigates existing pages for verification only.
- NO role selection on register (server already forces `customer` role).
- NO client test-infra addition (no vitest/RTL for client).
- NO removal of the existing `/login` route.
- Guest checkout + social login (Google, Apple) stay customer-only.
- Admin login must NOT be a copy-paste of the customer login. Objective checklist: (a) admin background hex ≠ customer background hex, (b) admin icon ≠ customer icon, (c) admin includes role badge, customer does not, (d) admin has credential-only form (no guest/social buttons), customer has guest+social buttons, (e) admin heading/subtext is role-specific (not customer copy).

## Verification strategy
> Zero human intervention - all verification is agent-executed.
- **Test decision:** tests-after (no client test infra exists) — build/lint/typecheck gates + Playwright-driven functional + visual QA as evidence.
- **Gates:** `npm run build`, `npm run lint`, `npx tsc --noEmit --project client/tsconfig.json` must all pass after every todo.
- **Playwright E2E QA:** covers all three login page renderings (distinct theme/badge/heading/copy), demo-account login flows (correct dashboard landing), cross-role order visibility, redirect correctness, wrong-role guard, and admin-not-customer-copy verification.
- **Evidence:** screenshots stored under `.omo/evidence/` or Playwright output dir. Server must be running (`npm run dev`) during Playwright QA.

## Execution strategy
### Parallel execution waves
- **Wave 1 (sequential):** T1 — refactor `LoginPage` to role-aware component. Blocker for everything else.
- **Wave 2 (parallel):** T2 + T3 — routes/redirects/logout + staff-login link, both depend on T1.
- **Wave 3 (sequential):** T4 — comprehensive Playwright QA, depends on T1+T2+T3.

### Dependency matrix
| Todo | Depends on | Blocks | Can parallelize with |
| --- | --- | --- | --- |
| 1 | — | 2, 3, 4 | — |
| 2 | 1 | 4 | 3 |
| 3 | 1 | 4 | 2 |
| 4 | 2, 3 | — | — |

## Todos
> Implementation + Test = ONE todo. Never separate.
<!-- APPEND TASK BATCHES BELOW THIS LINE WITH edit/apply_patch - never rewrite the headers above. -->

- [x] 1. Refactor `LoginPage.tsx` to role-aware component with per-role theming
  **What to do:** Refactor `client/src/pages/auth/LoginPage.tsx` to accept an optional `role` prop (`'customer' | 'merchant' | 'superadmin'`, defaults to `'customer'`). Replace all static content (heading, subtext, icon, button set) with a per-role config object. The config drives: surface/background color, card accent, icon (🍔 / Store / Shield), heading text, subtext, badge (hidden for customer, shown for merchant/admin), CTA label, and whether guest/Google/Apple buttons render. Customer keeps the warm-cream current look; merchant gets amber/rustic "Owner Portal"; admin gets dark charcoal "Platform Administration" matching `AdminLayout`'s `--color-secondary` header as the outer page background (the Card card stays white `--color-surface-raised`, so all form elements, error text, and inputs render on white).
  **Must NOT do:** Do not remove or change the existing form logic (email/password, loading, error handling). Do not alter the `login()` call. Do not touch guest/Google/Apple handlers — they stay in the component but are conditionally rendered per role. Ensure error messages (red text) remain readable on the dark admin theme (≥4.5:1 contrast).
  **Parallelization:** Wave 1 | Blocked by: — | Blocks: 2, 3, 4
  **References:** `client/src/pages/auth/LoginPage.tsx:1-112` (full component), `client/src/index.css:8-53` (CSS tokens), `DESIGN.md` (palette/type), `client/src/components/layout/MerchantLayout.tsx:39` (merchant branding), `client/src/components/layout/AdminLayout.tsx:40-48` (admin dark header), `client/src/components/ui/Card.tsx` (Card API), `client/src/components/ui/Button.tsx` (Button variants)
  **Acceptance criteria (agent-executable):**
  - `LoginPage` accepts optional `role` prop typed as `'customer' | 'merchant' | 'superadmin'`, defaults to `'customer'` when omitted
  - Rendering without `role` prop → customer theme (backward compat; existing `<LoginPage />` call sites don't break)
  - Rendering with `role="customer"`: warm-cream background, 🍔 icon, "Sign in to order" heading, guest + Google + Apple buttons visible, no badge, "Sign In" CTA, page title "Burger Republic — Customer Login"
  - Rendering with `role="merchant"`: amber/rustic accent, Store/🏪 icon, "Owner Portal" heading, "Manage your restaurant" subtext, "Owner" badge, NO guest/Google/Apple buttons, "Sign In to Owner Portal" CTA, page title "Burger Republic — Owner Portal"
  - Rendering with `role="superadmin"`: dark charcoal page background (`--color-secondary: #2D1B0E`), white card (`--color-surface-raised`), Shield/🛡️ icon, "Platform Administration" heading, user-management subtext, "Super Admin" badge, NO guest/Google/Apple buttons, "Sign In to Admin Panel" CTA, page title "Burger Republic — Platform Administration"
  - All three renderings pass `npx tsc --noEmit --project client/tsconfig.json` (no type errors)
  - Admin login passes objective not-copy-paste checklist: (a) background hex ≠ customer, (b) icon ≠ customer, (c) badge present ≠ customer, (d) credential-only ≠ customer, (e) heading/subtext ≠ customer
  - Error message text renders on white card → `--color-error` (#EF4444) contrast fine (card stays light even on dark admin page)
  **QA scenarios (happy + failure, exact tool + invocation):**
  - Happy: import `LoginPage`, render with each role prop. Verify the DOM contains role-specific heading, badge, icon; verify guest/Google/Apple buttons present only for customer. Render without role prop → customer theme (default). Evidence: browser screenshot per role via Playwright `browser_snapshot` and `browser_take_screenshot`.
  - Failure: Render with invalid role value → TypeScript compile error. Evidence: `npx tsc --noEmit --project client/tsconfig.json` fails with type error.
  **Commit:** Y | refactor(auth): role-aware LoginPage with per-role theming

- [x] 2. Add per-role login routes + role-aware redirects + role-aware logout
  **What to do:** (a) In `client/src/router.tsx`, add two standalone route entries: `{ path: '/merchant/login', element: <LoginPage role="merchant" /> }` and `{ path: '/admin/login', element: <LoginPage role="superadmin" /> }`. Keep existing `/login` route as customer (pass `role="customer"`). (b) In `client/src/components/auth/ProtectedRoute.tsx`, when `isAuthenticated` is false, use the current path prefix to build the role-appropriate login URL: paths starting with `/merchant/` → `/merchant/login?return=...`, paths starting with `/admin/` → `/admin/login?return=...`, all others → `/login?return=...`. (c) In `client/src/contexts/AuthContext.tsx`, read `state.role` before clearing on logout, compute the redirect URL: `superadmin` → `/admin/login`, `merchant` → `/merchant/login`, else `/login`.
  **Must NOT do:** Do not change how ProtectedRoute checks `allowedRoles` for authenticated users — only the unauthenticated redirect target. Do not change the 401 handler in `api/client.ts` (stays `/login` customer default — role-blind because the interceptor runs outside React context without access to auth state). Do not add new role logic or server calls.
  **Parallelization:** Wave 2 | Blocked by: 1 | Blocks: 4 | Parallelizable with: 3
  **References:** `client/src/router.tsx:75-77` (auth routes section), `client/src/components/auth/ProtectedRoute.tsx:1-33` (redirect logic at line 25), `client/src/contexts/AuthContext.tsx:121-124` (logout), `client/src/api/client.ts:23-25` (401 handler — verify only, do not change)
  **Acceptance criteria (agent-executable):**
  - Visiting `/merchant/login` renders LoginPage with merchant theme
  - Visiting `/admin/login` renders LoginPage with admin theme
  - Visiting `/login` renders LoginPage with customer theme (backward compat)
  - Visiting `/merchant/dashboard` while unauthenticated → redirected to `/merchant/login?return=%2Fmerchant%2Fdashboard`
  - Visiting `/admin/users` while unauthenticated → redirected to `/admin/login?return=%2Fadmin%2Fusers`
  - Visiting `/orders` while unauthenticated → redirected to `/login?return=%2Forders` (customer default)
  - Login as `owner@burgerrepublic.com` (merchant), click logout → URL is `/merchant/login`
  - Login as `admin@burgerrepublic.com` (superadmin), click logout → URL is `/admin/login`
  - Login as `alice@example.com` (customer), click logout → URL is `/login`
  - `npx tsc --noEmit --project client/tsconfig.json` passes
  **QA scenarios (happy + failure, exact tool + invocation):**
  - Happy: Navigate to each login URL via Playwright `browser_navigate`, verify snapshot shows correct theme. Login → logout, verify final URL. Navigate to protected route → verify redirect URL in browser address bar.
  - Failure: Login as merchant on customer `/login`, then try `/admin/users` — should redirect to `/forbidden` (role-guard preserved). Evidence: Playwright `browser_navigate` to `/admin/users` as merchant, verify snapshot shows ForbiddenPage content.
  **Commit:** Y | feat(auth): per-role login routes + role-aware redirects + logout

- [x] 3. Add staff-login discoverability link on customer login card
  **What to do:** In the role-aware `LoginPage` (already refactored in T1), add a small footer link below the "Register" link that appears ONLY when `role === 'customer'`. Text: "Owner or admin?" linking to `/merchant/login`. Style: discreet, muted text, matching the existing "Don't have an account? Register" pattern. On merchant and admin login pages, this link is absent.
  **Must NOT do:** Do not add the link to merchant or admin login pages. Do not change Navbar or any layout component.
  **Parallelization:** Wave 2 | Blocked by: 1 | Blocks: 4 | Parallelizable with: 2
  **References:** `client/src/pages/auth/LoginPage.tsx:103-108` (existing register link pattern — footer paragraph with `<Link to="/register">`)
  **Acceptance criteria (agent-executable):**
  - Customer login page (`/login`) shows a "Owner or admin?" link in the card footer, below the register link, linking to `/merchant/login`
  - Merchant login page (`/merchant/login`) does NOT show this staff-login link
  - Admin login page (`/admin/login`) does NOT show this staff-login link
  - Clicking the link on customer login navigates to `/merchant/login`
  **QA scenarios (happy + failure, exact tool + invocation):**
  - Happy: Playwright navigate to `/login`, verify snapshot contains "Owner or admin?" text and link. Click it → verify browser navigated to `/merchant/login`.
  - Failure: Navigate to `/merchant/login`, verify snapshot does NOT contain "Owner or admin?" text. Same for `/admin/login`.
  **Commit:** Y | feat(auth): staff-login discoverability link on customer login

- [x] 4. Playwright comprehensive E2E QA — all three login flows + cross-role visibility + visual distinctiveness
  **What to do:** Write and execute a Playwright E2E test covering every acceptance criterion from T1-T3, plus cross-role data visibility and visual distinctiveness checks. Use the existing Playwright MCP tools (`browser_navigate`, `browser_snapshot`, `browser_take_screenshot`, `browser_fill_form`, `browser_click`). The server must be running (`npm run dev` from project root).
  **Test checklist:**
  **Auth-state management:** Before each login segment in (b), (c), (d), (e), clear browser storage (localStorage + cookies) or explicitly logout to prevent stale auth state from carrying over between test users.

  (a) Visual distinctiveness: navigate to `/login`, `/merchant/login`, `/admin/login` in sequence — capture snapshot + screenshot of each. Verify each has distinct heading, badge presence (absent on customer, present on merchant/admin), background color, and icon. Verify admin login passes objective not-copy-paste checklist (different background hex, different icon, badge present, credential-only, different heading/subtext).
  (b) Demo-account login flow: fill `alice@example.com` / `password123` on `/login` → submit → verify redirect to `/` (customer home). Fill `owner@burgerrepublic.com` / `password123` on `/merchant/login` → submit → verify redirect ends at `/merchant/dashboard`. Fill `admin@burgerrepublic.com` / `password123` on `/admin/login` → submit → verify redirect ends at `/admin/dashboard`.
  (c) Cross-role order visibility (user-requested; navigates existing dashboards for QA only — no dashboard code changes): **Prerequisite:** ensure Stripe test-mode keys are set or use API-call fallback. Attempt: as customer alice, place an order (add item to cart → checkout → submit; use Stripe test card `4242 4242 4242 4242` if Stripe is configured). Then login as owner → navigate to `/merchant/orders` → verify alice's order appears. Then login as admin → verify the order is visible (via `/merchant/orders` or admin dashboard). **Fallback:** if Stripe/checkout fails, skip the live order placement and instead verify that alice's pre-existing seeded order (`alice@example.com` has 1 order per README) is visible in `/merchant/orders` as owner and admin. Document which path was used in the QA evidence.
  (d) ProtectedRoute redirect correctness: while unauthenticated, navigate to `/merchant/orders` → verify browser URL is `/merchant/login?return=%2Fmerchant%2Forders`. Navigate to `/admin/users` → verify URL is `/admin/login?return=%2Fadmin%2Fusers`. Navigate to `/orders` → verify URL is `/login?return=%2Forders`. Unprefixed routes (customer domain) fall back to `/login`.
  (e) Logout redirect correctness: login as owner → navigate to merchant dashboard → logout → verify final URL is `/merchant/login`. Same for admin (→ `/admin/login`), customer (→ `/login`).
  (f) Wrong-role guard preserved: login as `alice@example.com` (customer) → navigate to `/merchant/dashboard` → verify `/forbidden` page is shown. Login as `owner@burgerrepublic.com` (merchant) → navigate to `/admin/users` → verify `/forbidden` page is shown.
  (g) Responsive layout: resize browser to 375px, 768px, 1280px viewport widths at each login page — verify layout is usable (no overflow, form centered, buttons tappable at ≥44px).
  (h) Error states: trigger invalid login (wrong password) on each login page — verify error message is readable (contrast ok on dark admin theme) and dismisses on next attempt.
  (i) `npm run build` passes at end.
  **Must NOT do:** Do not modify any source files during this todo — pure verification.
  **Parallelization:** Wave 3 | Blocked by: 2, 3 | Blocks: —
  **References:** T1 acceptance criteria, T2 acceptance criteria, T3 acceptance criteria, `client/src/router.tsx` (all routes), README demo accounts section, `.playwright-mcp/` directory
  **Acceptance criteria (agent-executable):** All checklist items (a) through (g) pass. Screenshots saved for each verification point. `npm run build` exits 0.
  **QA scenarios:** This todo IS the comprehensive QA — its own checklist doubles as the QA evidence. Each checklist item produces a Playwright snapshot/screenshot as proof.
  **Commit:** Y | test(auth): Playwright E2E for role-differentiated login + cross-role visibility

## Final verification wave
> Runs in parallel after ALL todos. ALL must APPROVE. Surface results and wait for the user's explicit okay before declaring complete.
- [x] F1. Plan compliance audit
- [x] F2. Code quality review
- [x] F3. Real manual QA
- [x] F4. Scope fidelity

## Commit strategy
- One atomic conventional-commit per todo (4 commits total).
- Each commit only after the todo's acceptance criteria pass + lint/typecheck green.
- Commit messages follow conventional-commits: `type(scope): summary`.
- Use `git-master` skill for clean staging and commit.

| Todo | Commit message |
| --- | --- |
| 1 | `refactor(auth): role-aware LoginPage with per-role theming` |
| 2 | `feat(auth): per-role login routes + role-aware redirects + logout` |
| 3 | `feat(auth): staff-login discoverability link on customer login` |
| 4 | `test(auth): Playwright E2E for role-differentiated login + cross-role visibility` |

## Success criteria
1. Navigating to `/login`, `/merchant/login`, and `/admin/login` renders three visually distinct login screens — each with a different background color, icon, heading, badge presence, and CTA label.
2. Admin login is NOT a visual copy-paste of customer login (different background/accent/icon/structure).
3. Each demo account (`admin@burgerrepublic.com`, `owner@burgerrepublic.com`, `alice@example.com`) can log in on its respective route and lands in the correct dashboard.
4. An unauthenticated visit to `/merchant/dashboard` redirects to `/merchant/login?return=...` (not `/login`).
5. Logging out as merchant lands on `/merchant/login`; as admin on `/admin/login`; as customer on `/login`.
6. A customer-placed order is visible in the merchant and admin order lists (cross-role visibility preserved).
7. Wrong-role access still shows `/forbidden` (role-guard preserved).
8. `npm run build`, `npm run lint`, and `npx tsc --noEmit --project client/tsconfig.json` all pass with zero errors.
9. No server code, schema, or dependency was changed.
