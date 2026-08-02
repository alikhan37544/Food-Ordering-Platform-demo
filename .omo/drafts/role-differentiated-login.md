---
slug: role-differentiated-login
status: plan-generated
intent: clear
review_required: true
plan_path: .omo/plans/role-differentiated-login.md
plan_sha256: f0d8abc2328b65dc034d9ae28f5578cccaba6b2f3c12d220b331223356e7f10f
review_round_id: review-r2-20260802
round_status: approved
pending-action: deliver handoff and ask start-or-review question
approach: Refactor the single role-blind LoginPage into a role-aware auth experience: one shared LoginPage component driven by a role prop, mounted at three routes (/login customer, /merchant/login owner, /admin/login superadmin) with full per-role theming where each login page visually COMMUNICATES what that role can do (customer = ordering food, merchant = business operations, admin = platform administration + user management). Admin must NOT be a copy-paste of customer. Make ProtectedRoute/logout/401 redirects role-aware; verify via build/lint/typecheck gates + Playwright QA of all three flows including cross-role order visibility (customer order visible to merchant + admin).
review_history:
  r1:
    momus: CHANGES_REQUESTED (3 issues — Stripe dependency in T4, staff-link optionality contradiction, admin contrast confirmed fine)
    independent: CHANGES_REQUESTED (5 issues — role prop required breaks T1 build, staff-link optionality, error contrast unspecified, T4 checkout no fallback, T4 auth-state clearing missing)
    fixes_applied: role→optional default customer, staff-link mandatory, admin card-background clarified, T4 Stripe bypass+fallback, T4 auth-state clearing steps
  r2:
    momus: CHANGES_REQUESTED (1 remaining — TL;DR line 15 said "optional" for staff-link, contradicting Must have + T3)
    independent: CHANGES_REQUESTED (1 remaining — same TL;DR contradiction)
    fixes_applied: line 15 changed from "optional" to "A discreet staff-login link on the customer card footer connects owners and admins to their portals"
    verdict: both lanes confirmed 4/5 fixes resolved; 5th fix (TL;DR wording) now applied → **APPROVED**
review:
  momus:
    status: launching
    workspace_root: /home/understressengineer/programming/Food-Ordering-Platform-demo
    runtime_home: null
    target: .omo/plans/role-differentiated-login.md
    round_id: review-r2-20260802
    plan_sha256: 557b5b9cfe6a95c3a09a1e5c11a00db60da7ef749d3cc033ee83dde4fb2aa7f4
    launch_id: launch-momus-r2
    session: ses_03ebf2d47ffeumZjkVTEmWl4pW
    result: null
  independent:
    status: launching
    workspace_root: /home/understressengineer/programming/Food-Ordering-Platform-demo
    runtime_home: null
    target: .omo/plans/role-differentiated-login.md
    round_id: review-r2-20260802
    plan_sha256: 557b5b9cfe6a95c3a09a1e5c11a00db60da7ef749d3cc033ee83dde4fb2aa7f4
    launch_id: launch-indep-r2
    session: ses_03ebf1691ffeqZ7HB892xoc3jU
    result: null
---

# Draft: role-differentiated-login

## Components (topology ledger)
<!-- Lock the SHAPE before depth. One row per top-level component that can succeed or fail independently. -->
<!-- id | outcome (one line) | status: active|deferred | evidence path -->
| id | outcome | status | evidence path |
| --- | --- | --- | --- |
| C1 auth-page | Customer / owner / admin login screens are visually and structurally distinct | active | client/src/pages/auth/LoginPage.tsx |
| C2 routing-redirects | Role-specific login routes exist; ProtectedRoute/logout/401 redirects land in the correct role's login | active | client/src/router.tsx:76, ProtectedRoute.tsx:25, AuthContext.tsx:123, api/client.ts:24 |
| C3 visual-system | Per-role theme tokens (accent/surface/badge/copy/icon) consistent with existing differentiated layouts | active | index.css:8-53, MerchantLayout.tsx, AdminLayout.tsx, DESIGN.md |
| C4 entry-points | Navbar/logout/footer links reach the right login per audience; demo-account affordance | active | Navbar.tsx:107-113 |
| C5 verification | build + lint + typecheck + Playwright QA prove all three flows distinct and working | active | client has no test infra (server-only vitest) |

## Open assumptions (announced defaults)
<!-- Record any default you adopt instead of asking, so the user can veto it at the gate. -->
| assumption | adopted default | rationale | reversible? |
| --- | --- | --- | --- |
| Role is passed/encoded at the login route level, not inferred from email | route + `role` prop drives theme & copy | role-blind single page is the root cause; email pre-detection is fragile (email unknown until submit) | yes |
| Merchant "owner" = existing `merchant` role; admin = `superadmin` | map `customer | merchant | superadmin` to the three login faces | matches README demo accounts + server roles | yes |
| Role check stays server-side; login page is presentation only | no auth-rule changes in server | security boundary unchanged | n/a |
| Guest checkout + social login buttons stay customer-only | owner/admin logins are credential-only | staff never checkout as guests | yes |

## Findings (cited - path:lines)
- **Single shared login component for ALL roles.** `client/src/pages/auth/LoginPage.tsx` (whole file, esp. 43-111) renders identical JSX — 🍔 emoji, "Welcome Back", "Sign in to your account", same Card/Input/Button — with zero role awareness: no prop, no `useSearchParams` role read, no conditional rendering.
- **Single role-blind route.** `client/src/router.tsx:76` mounts only `{ path: '/login', element: <LoginPage /> }`. No `/merchant/login` or `/admin/login`. Register (`RegisterPage.tsx`) is customer-only (no role selection).
- **Role only matters AFTER login.** `client/src/contexts/AuthContext.tsx:83-106` — `login()` redirects superadmin → `/admin/dashboard`, merchant → `/merchant/dashboard`, customer → `/`. The pre-login page never knows or shows the role.
- **All redirects into login are uniform.** `client/src/components/auth/ProtectedRoute.tsx:25` → `/login?return=<path>` for any unauthenticated role; logout `AuthContext.tsx:123` and 401 handler `client/src/api/client.ts:24` also both go to `/login`.
- **The layouts ARE differentiated — which makes the login pages feel blander by contrast.** MerchantLayout sidebar title "Merchant Panel" (`MerchantLayout.tsx:39`); AdminLayout dark `--color-secondary` header "Super Admin Panel" (`AdminLayout.tsx:40-48`); customer Navbar uses warm-cream surface tokens. All three share the same CSS custom properties (`client/src/index.css:8-53`) but the dashboards diverge while the auth pages do not.
- **Design system exists** — `DESIGN.md` palette/type/radii; admin dark accent and merchant amber already have in-repo precedent to reuse.
- **No client-side test infra** — vitest config + tests exist only under `server/tests/`; client QA must be build/lint/typecheck + browser-driven.

## Decisions (with rationale)
1. **Separate per-role routes (owner-approved).** `/login` (customer), `/merchant/login` (merchant/owner), `/admin/login` (superadmin). One shared `LoginPage` component takes a `role` prop; routes mount it with the role. `/login` stays as the customer default for backward compat (existing bookmarks/links). Rationale: public URLs are the cleanest, most standard way to give each audience its own door; enables per-role theming without runtime role inference.
2. **Full per-role theme (owner-approved).** Customer = warm cream + burger brand (current look, minus guest/social clutter is kept); Owner = amber/rustic "Owner Portal" with role badge + storefront icon; Admin = dark charcoal "Platform Administration" (matches AdminLayout's dark header) with role badge + shield icon. Credential-only for owner/admin (no guest/social). Role badge on card for owner/admin. Rationale: layouts are already strongly differentiated — the login door should match each world.
3. **Build gates + Playwright QA (owner-approved).** No new client test infra. Gates: `npm run build`, `npm run lint`, `tsc --noEmit`. QA: Playwright-driven functional + visual verification of all three flows with screenshots as evidence.
4. **Role-aware redirects.** `ProtectedRoute` sends unauthenticated users to their role's login with `?return=`; logout returns to the logging-out user's own role login; 401 handler keeps `/login` (customer default). Rationale: no more owner landing on the customer login.
5. **Per-role login must COMMUNICATE what that role can do, not just label it.** Customer login → food-ordering purpose (menu imagery, "Order your favorites"); Merchant login → business operations (order management, status changes, stats, menu editing — "Manage your restaurant"); Admin login → platform administration + user management — must NOT be a copy-paste of the customer login.
6. **Presentation-only.** No server/auth/role/JWT changes. Register stays customer-only (server already forces `customer` role on self-registration).

## Scope IN
- **LoginPage.tsx** (`client/src/pages/auth/LoginPage.tsx`) — role-aware refactor:
  - Customer role: food-ordering theme — menu/food visuals, "Order your favorites" / "Sign in to order", guest + Google + Apple buttons kept. Warm cream + burger brand.
  - Merchant role: business-operations theme — "Owner Portal / Manage your restaurant" with capabilities listed (orders, stats, menu, status changes), storefront icon, credential-only. Amber/rustic.
  - Admin role: platform-administration theme — "Platform Administration / Super Admin" with user management highlighted, shield icon, credential-only. Dark charcoal matching AdminLayout. Must NOT be a copy-paste of customer.
- **router.tsx** (`client/src/router.tsx`) — add `/merchant/login` + `/admin/login` routes; keep `/login`.
- **ProtectedRoute.tsx** (`client/src/components/auth/ProtectedRoute.tsx`) — role-aware login redirect target.
- **AuthContext.tsx** (`client/src/contexts/AuthContext.tsx`) — logout redirects to the user's role login.
- **api/client.ts** — 401 redirect stays `/login` (customer default) — verify only.
- **Navbar.tsx** — no change required (customer links); optional discreet "Staff login" link on customer login footer.
- **index.css** — per-role theme tokens only if needed (prefer component-scoped overrides via data-role wrapper).
- **QA — Playwright evidence:**
  - Each login page renders distinct heading/badge/theme/copy communicating its role's purpose.
  - Login as each demo account lands in the correct dashboard.
  - Customer places an order → order is visible in merchant and admin order lists (cross-role visibility preserved).
  - ProtectedRoute from `/merchant/dashboard` redirects to `/merchant/login?return=...`.
  - Logout returns to the user's own role login.
  - Wrong-role → `/forbidden` still works.

## Scope OUT (Must NOT have)
- NO server changes: no auth routes, role logic, JWT, seed, schema edits.
- NO new dependencies / no design-system overhaul / no changes to dashboards, layouts, or sidebars.
- NO role selection on register (security: server forces customer; do not re-open).
- NO client test-infra addition (no vitest/RTL for client).
- NO removal of the existing `/login` route (backward compat).
- Guest checkout + social login stay customer-only.
- Admin login must NOT be a copy-paste of the customer login (visual copy-paste explicitly forbidden).

## Open questions
RESOLVED (all three forks answered by owner on 2026-08-02):
1. URL structure → Separate per-role routes. 2. Visual depth → Full per-role theme. 3. Test strategy → Build gates + Playwright QA.

## Approval gate
status: plan-generated
next-action: wait for Metis gap analysis result → fold findings → fill TL;DR → deliver handoff (CLEAR, review_required: false → ask start-now-or-review question and stop).
<!-- When exploration is exhausted and unknowns are answered, set status: awaiting-approval. -->
<!-- That durable record is the loop guard: on a later turn read it and resume at the gate instead of re-running exploration. -->
