# 🍔 Burger Republic — Food Ordering Platform

A full-stack, single-tenant food ordering platform for a premium British burger joint. Built with Express, React, PostgreSQL, and Tailwind CSS.

## Architecture

```
food-ordering-platform/
├── shared/          # Shared TypeScript types + money utilities
│   └── src/
│       ├── types.ts     # Domain interfaces (User, Product, Order, etc.)
│       └── money.ts     # GBP formatting + tax computation
├── server/          # Express API + PostgreSQL
│   └── src/
│       ├── app.ts           # Express app wiring
│       ├── config.ts        # Environment config
│       ├── index.ts         # Server entry point
│       ├── db/
│       │   ├── schema.sql   # PostgreSQL schema (13 tables)
│       │   ├── connection.ts # postgres.js connection pool
│       │   ├── seed.ts      # Demo data seeder
│       │   └── images.ts    # Unsplash image URLs
│       ├── routes/          # 15 route files (auth, orders, products, etc.)
│       ├── services/        # 14 service files (business logic)
│       ├── middleware/       # Auth, role-guard, validation, error handling
│       └── utils/           # JWT, password hashing, errors, logger
├── client/          # React + Vite + Tailwind frontend
│   └── src/
│       ├── App.tsx          # Provider tree (Auth → Cart → Toast → Router)
│       ├── router.tsx       # All routes (customer, merchant, admin, auth)
│       ├── api/             # Axios API client layer (14 domain modules)
│       ├── components/      # Reusable UI + domain components
│       ├── contexts/        # AuthContext, CartContext, BusinessContext
│       ├── hooks/           # useAuth, useCart, useBusiness
│       └── pages/           # Customer, merchant, admin, auth, error pages
└── api/             # Vercel serverless entry point
    └── index.js
```

**Tech Stack**: Express 4, React 18, PostgreSQL (via postgres.js), Tailwind CSS 3, Vite 5, react-router-dom v6, Zod validation, JWT auth, Stripe integration

## Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL running locally (or a Neon database URL)

### Setup

```bash
# 1. Clone and install
git clone <repo-url>
cd Food-Ordering-Platform-demo
npm install

# 2. Configure environment
# Edit server/.env with your PostgreSQL URL:
#   DATABASE_URL=postgres://postgres:postgres@localhost:5432/burger_republic

# 3. Create database and seed
createdb burger_republic  # or use psql
npm run seed

# 4. Start development servers
npm run dev
# Server: http://localhost:3001
# Client: http://localhost:5173 (proxies /api to server)
```

### LAN Access (for testing from other devices)

```bash
npm run dev:lan
# Client accessible at: http://192.168.1.46:5173
```

## Demo Accounts

All passwords: **`password123`**

| Role | Email | Access |
|------|-------|--------|
| Superadmin | `admin@burgerrepublic.com` | Platform admin, user management, audit logs |
| Merchant | `owner@burgerrepublic.com` | Menu management, orders, reports, discounts |
| Customer | `alice@example.com` | Browse, order, loyalty (150 points, 1 order) |
| Customer | `bob@example.com` | Browse, order |
| Customer | `carol@example.com` | Browse, order (300 loyalty points) |
| Customer | `eve@example.com` | Browse, order (referral code: EVE10) |

## Promo Codes

| Code | Discount | Min Order | Notes |
|------|----------|-----------|-------|
| `WELCOME10` | 10% off | £10 | First orders only |
| `FREESHAKE` | £4.99 off | £15 | Any order |
| `BURGER20` | 20% off | £20 | Any order |

## API Reference (65 endpoints)

All endpoints are mounted under `/api`. Auth: 🔓 Public | 🔒 Any user | 🛡️ Merchant/Superadmin | 👑 Superadmin only

### Health
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/health` | 🔓 | Health check |

### Auth
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | 🔓 | Register (email, name, password, phone, referralCode) |
| POST | `/api/auth/login` | 🔓 | Login → returns JWT + refresh token + user |
| POST | `/api/auth/refresh` | 🔓 | Rotate refresh token |
| POST | `/api/auth/guest` | 🔓 | Guest token marker |
| GET | `/api/auth/me` | 🔒 | Current user profile |
| POST | `/api/auth/google` | 🔓 | Google social login |
| POST | `/api/auth/apple` | 🔓 | Apple social login |
| POST | `/api/auth/change-password` | 🔒 | Change password |

### Business
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/business` | 🔓 | Get Burger Republic config |
| GET | `/api/business/config` | 🔓 | Business configuration |
| PUT | `/api/business` | 🛡️ | Update business config |

### Categories
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/categories` | 🔓 | List categories |
| POST | `/api/categories` | 🛡️ | Create category |
| PUT | `/api/categories/:id` | 🛡️ | Update category |
| DELETE | `/api/categories/:id` | 🛡️ | Soft-delete (deactivate) |
| PATCH | `/api/categories/reorder` | 🛡️ | Reorder categories |

### Products
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/products` | 🔓 | List products (query: `category_id`, `search`) |
| GET | `/api/products/:id` | 🔓 | Product detail with variants + extras |
| POST | `/api/products` | 🛡️ | Create product |
| PUT | `/api/products/:id` | 🛡️ | Update product |
| DELETE | `/api/products/:id` | 🛡️ | Soft-delete |
| PATCH | `/api/products/:id/availability` | 🛡️ | Toggle availability |

### Orders
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/orders` | 🔓 | Place order (auth or guest with email/name) |
| GET | `/api/orders` | 🔒 | List orders (customers scoped to own) |
| GET | `/api/orders/:id` | 🔒 | Order detail (customers: own orders only) |
| PATCH | `/api/orders/:id/status` | 🛡️ | Update order status |
| GET | `/api/orders/track/:id` | 🔓 | Public order tracking with timeline |
| POST | `/api/orders/:id/reorder` | 🔒 | Reorder from past order |

### Order Status Transitions
```
pending → accepted → preparing → ready → out_for_delivery → delivered → completed
  ↓          ↓           ↓         ↓           ↓
cancelled  cancelled  cancelled cancelled  cancelled
completed → refunded
```

### Promos
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/promos` | 🛡️ | List all promos |
| POST | `/api/promos` | 🛡️ | Create promo code |
| PUT | `/api/promos/:id` | 🛡️ | Update promo |
| DELETE | `/api/promos/:id` | 🛡️ | Soft-delete |
| POST | `/api/promos/validate` | 🔓 | Validate code (`code`, `subtotal`, `userId`) |
| GET | `/api/promos/:code` | 🔓 | Get promo by code |

### Reviews
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/reviews` | 🔓 | Paginated reviews (`page`, `limit`) |
| POST | `/api/reviews/:orderId/review` | 🔒 | Submit review (rating 1-5, comment) |
| GET | `/api/reviews/stats` | 🔓 | Aggregate review stats |

### Users
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/users/me/profile` | 🔒 | Own profile with addresses |
| PUT | `/api/users/me/profile` | 🔒 | Update own profile |
| GET | `/api/users/me/admin/users` | 👑 | List all users |
| PUT | `/api/users/me/admin/users/:id/role` | 👑 | Change user role |
| PUT | `/api/users/me/admin/users/:id/suspend` | 👑 | Suspend/reactivate user |

### Addresses
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/users/me/addresses/me` | 🔒 | List own addresses |
| POST | `/api/users/me/addresses/me` | 🔒 | Create address |
| PUT | `/api/users/me/addresses/me/:id` | 🔒 | Update address |
| DELETE | `/api/users/me/addresses/me/:id` | 🔒 | Delete address |
| PATCH | `/api/users/me/addresses/me/:id/default` | 🔒 | Set as default address |

### Loyalty
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/loyalty/me` | 🔒 | Balance + transaction history |
| POST | `/api/loyalty/me/redeem` | 🔒 | Redeem points |
| POST | `/api/loyalty/birthday-check` | 🔒 | Birthday bonus check |
| POST | `/api/loyalty/referral/:code` | 🔒 | Claim referral points |

### Notifications
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/api/notifications` | 🔒 | Paginated list |
| PATCH | `/api/notifications/:id/read` | 🔒 | Mark one as read |
| PATCH | `/api/notifications/read-all` | 🔒 | Mark all as read |
| GET | `/api/notifications/unread-count` | 🔒 | Unread notification count |

### Stripe
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/stripe/create-payment-intent` | 🔒 | Create Stripe payment intent |
| POST | `/api/stripe/webhook` | 🔓 | Stripe webhook (raw body, signature verified) |

### Reports (Merchant/Superadmin only)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/reports/sales` | Sales report (`from`, `to`, `groupBy`) |
| GET | `/api/reports/products` | Top products report |
| GET | `/api/reports/customers` | Customer analytics |
| GET | `/api/reports/vat` | VAT report |
| GET | `/api/reports/payments` | Payment report |

### Admin (Superadmin only)
| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/admin/dashboard` | Dashboard stats |
| GET | `/api/admin/analytics` | Platform analytics |
| GET | `/api/admin/audit-logs` | Audit logs (filterable, paginated) |

## User Flow Walkthrough

### Customer Flow
1. **Browse Menu** (`/menu`) — Browse 10 products across 4 categories (Burgers, Sides, Shakes, Kids Meals). Filter by category, search by name.
2. **View Product** (`/product/:id`) — See product details, nutrition info, allergens, select variant (Single/Double/Regular/Large), add extras (Extra Patty, Extra Cheese, Avocado, Fried Egg), adjust quantity.
3. **Cart** (`/cart`) — Review items, adjust quantities, apply promo codes (WELCOME10, FREESHAKE, BURGER20). Free delivery on orders ≥ £25.
4. **Checkout** (`/checkout`) — Choose delivery or collection, enter address (for delivery), optional scheduled time, notes. Place order.
5. **Order Tracking** (`/order/:id`) — Real-time status with visual timeline. Leave a review once completed. One-click reorder.
6. **Order History** (`/orders`) — View all past orders, click to track.
7. **Profile** (`/profile`) — Manage addresses (CRUD + set default), view loyalty points (earned per order at checkout), manage notifications, update profile info.
8. **Guest Checkout** — Browse menu, add to cart, and checkout without an account. Just provide name and email.

### Merchant Flow
1. **Dashboard** (`/merchant/dashboard`) — KPI cards + recent orders + quick action buttons.
2. **Menu Management** (`/merchant/menu`) — Create/edit/delete products and categories, toggle availability, reorder categories.
3. **Orders** (`/merchant/orders`) — View all orders, filter by status, expand for details. Update status: Accept → Prepare → Ready → Out for Delivery → Deliver → Complete. Or cancel at any pre-delivery stage.
4. **Customers** (`/merchant/customers`) — View customer list with order stats.
5. **Discounts** (`/merchant/discounts`) — Create/manage promo codes (percentage or fixed amount, first-order-only flag, date windows).
6. **Delivery Settings** (`/merchant/delivery`) — Configure delivery radius, fee, free delivery threshold.
7. **Settings** (`/merchant/settings`) — Business info, branding colors (white-label theming).
8. **Reports** (`/merchant/reports`) — 5 report tabs: Sales, Products, Customers, VAT, Payments with date range filters.

### Admin Flow
1. **Dashboard** (`/admin/dashboard`) — Platform-wide KPIs.
2. **Business Management** (`/admin/businesses`) — View/manage white-label business configuration.
3. **User Management** (`/admin/users`) — Search users, change roles (customer/merchant/superadmin), suspend/reactivate.
4. **Audit Logs** (`/admin/audit-logs`) — Filterable, paginated activity logs.
5. **Settings** (`/admin/settings`) — Platform-level configuration.

## White-Label Theming

The platform supports dynamic branding via CSS custom properties. Business colors are set in merchant settings and applied globally:
- `--color-primary` — Main brand color (default: warm amber #FF5722)
- `--color-secondary` — Secondary color (default: white)
- All UI components reference these tokens for consistent theming

## Tax & Pricing

- All prices in **GBP (£)**
- **VAT**: 20% (configurable via business settings)
- Tax formula: `(subtotal - discount + delivery_fee) * (tax_rate / 100)`
- Delivery fee: £3.50 (free for orders ≥ £25)

## Testing

```bash
# Run all server tests (11 integration tests with PostgreSQL)
npm test

# Run specific test file
npm test -w server -- tests/smoke.test.ts
```

## Production Build

```bash
npm run build
# Outputs: shared/dist, server/dist, client/dist
```

## Database Schema

13 PostgreSQL tables:
- `users` — Customer, merchant, and admin accounts
- `categories` — Menu categories
- `products` — Menu items with allergens, nutrition
- `product_variants` — Size/price options
- `product_extras` — Add-on toppings
- `orders` — Orders with guest support, delivery/collection
- `order_items` — Line items with nutrition snapshots
- `order_item_extras` — Selected extras per line item
- `promo_codes` — Discount codes
- `reviews` — One review per completed order
- `saved_addresses` — UK postcode-validated addresses
- `notifications` — Order status + promo notifications
- `loyalty_transactions` — Points earned/redeemed
- `audit_logs` — Activity tracking

See `server/src/db/schema.sql` for the full DDL.

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Database init failed" | Ensure PostgreSQL is running. Check `DATABASE_URL` in `server/.env` |
| Orders return 404 | Run `npm run seed` to populate test data |
| Client can't reach API | Vite proxies `/api` to `localhost:3001`. Ensure server is running |
| LAN access blocked | Run `npm run dev:lan`. Check firewall allows port 5173. Update `server/.env` `CLIENT_URL` |

## License

Demo project — Burger Republic food ordering platform.
