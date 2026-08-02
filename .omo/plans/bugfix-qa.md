# Food Ordering Platform — All Bugs Fix + End-to-End QA

## Prerequisites
- PostgreSQL running; `burger_republic` and `burger_republic_test` databases must exist
- `npm install` complete
- `npm test` must pass as baseline (Wave 0 gate)

## Bug Root-Cause Table (17 bugs, all confirmed in source)

| # | Bug | Primary Files |
|---|-----|---------------|
| 1 | Guest checkout dead | `client/src/router.tsx:53-68`, `client/src/contexts/AuthContext.tsx:122-144`, `client/src/pages/customer/CheckoutPage.tsx:78-79`, `server/src/routes/orders.routes.ts:77-84` |
| 2 | Loyalty 4-endpoint mismatch | `client/src/api/loyalty.ts` vs `server/src/routes/loyalty.routes.ts` |
| 3 | change-password PUT vs POST | `client/src/api/auth.ts:53` vs `server/src/routes/auth.routes.ts:147` |
| 4 | No business update endpoint | `server/src/routes/businesses.routes.ts`, `server/src/services/business.service.ts` |
| 5 | Admin business endpoints missing | `client/src/api/admin.ts:35-57` vs `server/src/routes/admin.routes.ts` |
| 6 | categories reorder PUT vs PATCH | `client/src/api/categories.ts:21` vs `server/src/routes/categories.routes.ts:122` |
| 7 | Timeline timestamps dead | `server/src/db/schema.sql:86-87`, `order.service.ts:423,498-525`, `client/.../OrderTrackingPage.tsx:91` |
| 8 | Timeline broken for completed/cancelled | `server/src/services/order.service.ts:504-522` |
| 9 | Promo first-order-only asymmetry | `client/.../CartPage.tsx:26-29` vs `server/.../order.service.ts:232-241` |
| 10 | Admin dashboard shape mismatch | `server/.../admin.service.ts:31-38` vs `client/.../admin.ts:4-13` |
| 11 | Reports shapes mismatch (5) | `server/.../report.service.ts` vs `client/src/api/reports.ts:9-41` |
| 12 | Self-register as superadmin | `server/src/routes/auth.routes.ts:11-18` + `auth.service.ts:45,67` |
| 13 | Profile update no-op | `client/.../ProfilePage.tsx:56-60` |
| 14 | page/limit silently stripped | `products.routes.ts:60-66`, `orders.routes.ts:62-64` |
| 15 | Reorder drops extras | `server/.../order.service.ts:545-554` |
| 16 | Variant-less item = £0 | `server/.../order.service.ts:118-134` |
| 17 | Seed has no order_item_extras | `server/src/db/seed.ts:290-309` |

## Key Design Decisions
1. **BUG 1**: Remove `ProtectedRoute` from `/cart` + `/checkout`; `loginAsGuest` does NOT set `isAuthenticated` (anonymous mode). Server unchanged — `optionalAuth` + guest field check already works.
2. **BUG 7/8**: New `order_status_history` table with per-status timestamps. `getOrderTracking` builds full timeline + timestamps from history.
3. **BUG 4/5**: In-memory mutable business object (single-tenant demo; resets on restart).
4. **BUG 9**: Pass `userId` from CartPage; subtotal includes extras (use `useCart().subtotal`).
5. **BUG 11/10**: Server shapes are correct; client aligns to them. Admin dashboard: server adopts client's snake_case contract.
6. **BUG 14**: Real server-side pagination (LIMIT/OFFSET + COUNT, paginated envelope keeps `data` as array).

## Execution Waves

### Wave 0 — Baseline (1 task)
- **T0**: Verify `npm test`, `npm run lint`, `npm run build` green. Confirm Postgres + `burger_republic_test`. No code changes. Category: quick.

### Wave 1 — Independent micro-fixes (7 tasks, fully parallel)
- **T1 BUG 3**: `client/src/api/auth.ts:49-54` — change `put` → `post` (changePassword). Category: quick, [programming]. Commit: `fix(auth): use POST for change-password`
- **T2 BUG 6**: `client/src/api/categories.ts:20-22` — change `put` → `patch` (reorder). Category: quick, [programming]. Commit: `fix(categories): reorder via PATCH`
- **T3 BUG 2**: `client/src/api/loyalty.ts` — align 4 paths to server: `GET /me`, `POST /me/redeem`, `POST /birthday-check`, `POST /referral/:code`. Update ProfilePage LoyaltyTab type from `points` to `balance`. Category: unspecified-low, [programming]. Commit: `fix(loyalty): align client endpoints with server`
- **T4 BUG 9**: `client/src/pages/customer/CartPage.tsx:22-41` — pass `userId: user?.id` from useAuth; use `subtotal` from useCart (includes extras). Category: quick, [programming]. Commit: `fix(cart): pass userId to promo validation`
- **T5 BUG 13**: New `client/src/api/users.ts` + `client/src/pages/customer/ProfilePage.tsx:56-60` — wire handleSave to PUT /users/me/profile. Category: quick, [programming]. Commit: `fix(profile): persist profile updates`
- **T6 BUG 12**: `server/src/routes/auth.routes.ts:11-18` (drop role from registerSchema) + `server/src/services/auth.service.ts:45,67` (hardcode customer). TDD: `server/tests/auth.test.ts`. Category: unspecified-low, [programming]. Commit: `fix(auth): force customer role on self-registration`
- **T7 BUG 1**: `client/src/router.tsx:53-68` (unwrap /cart, /checkout) + `client/src/contexts/AuthContext.tsx:122-144` (loginAsGuest no setAuth; isAuthenticated:false, guest:true). TDD: `server/tests/guest-checkout.test.ts`. Category: unspecified-high, [programming]. Commit: `fix(checkout): enable anonymous guest checkout`

### Wave 2 — Server routes/services (4 tasks, parallel)
- **T8 BUG 4**: `server/src/routes/businesses.routes.ts` (add PUT /) + `server/src/services/business.service.ts` (mutable state + updateBusiness). TDD: `server/tests/business.test.ts`. Category: unspecified-high, [programming]. Commit: `feat(business): add update endpoint`
- **T9 BUG 5+10**: `server/src/routes/admin.routes.ts` (add /businesses CRUD) + `server/src/services/admin.service.ts` (snake_case + business fields) + `server/src/services/business.service.ts`. TDD: `server/tests/admin.test.ts`. Category: unspecified-high, [programming]. Commit: `feat(admin): businesses endpoints + align dashboard shape`
- **T10 BUG 11**: `client/src/api/reports.ts` + `client/src/pages/merchant/ReportsPage.tsx` — align types to server shapes (SalesReport, ProductReport, CustomerReport, VatReport, PaymentReport). Category: visual-engineering, [programming]. Commit: `fix(reports): align client to server response shapes`
- **T11 BUG 14+15+16**: `server/src/services/order.service.ts` (pagination in listOrders, reorder with extras, variant-less fallback price) + `server/src/routes/products.routes.ts` + `server/src/routes/orders.routes.ts` (page/limit schema) + `server/src/services/product.service.ts` (listProducts pagination). TDD: `server/tests/orders-core.test.ts`. Category: deep, [programming]. Commit: `fix(orders): paginate lists, reorder extras, price variant-less items`

### Wave 3 — Timeline (depends on T11)
- **T12 BUG 7+8**: `server/src/db/schema.sql` (order_status_history table) + `server/src/services/order.service.ts` (placeOrder pending history, updateOrderStatus history, getOrderTracking timeline+timestamps) + `shared/src/types.ts` (Order.timestamps) + `client/src/pages/customer/OrderTrackingPage.tsx:91` (pass timestamps prop). TDD: `server/tests/timeline.test.ts`. Category: ultrabrain, [programming]. Commit: `feat(tracking): per-status timestamps + terminal-state handling`

### Wave 4 — Seed data (depends on T12)
- **T13 BUG 17 + backfill**: `server/src/db/seed.ts` — insert order_item_extras (reconcile totals) + status history backfill for existing orders. TDD: extend smoke test or new test. Category: unspecified-high, [programming]. Commit: `feat(seed): extras rows + status history backfill`

### Wave 5 — End-to-End QA
- Customer flow (browse → cart → promo → checkout logged-in + guest → tracking → reorder → history → profile → loyalty)
- Merchant flow (dashboard → menu → orders → customers → discounts → delivery → settings → reports)
- Admin flow (dashboard → businesses → users → audit logs → settings)
- Full test suite: `npm test`, `npm run lint`, `npm run build` all green

## Commit Strategy
One atomic conventional-commit per bug fix. Git-master skill for each commit. Files staged per task only — no mixing fixes. Each commit only after TDD passes + lint/typecheck green.

## Notepad
/tmp/ulw-20260802-113451.tj88FM.md
