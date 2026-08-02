// no-excuse-ok: any — seed file with explicit literal data, no external input
// Burger Republic — single-burger-joint seed data (GBP, UK, async postgres.js)
import { getSeedDb } from "./connection.js";
import { assertSeedAllowed } from "./seed-guard.js";
import { hashPasswordSync } from "../utils/password.js";
import { logger } from "../utils/logger.js";
import { IMAGE_URLS } from "./images.js";

// ─── helpers ────────────────────────────────────────────────────────────────

/** Extract id values from RETURNING rows, in insertion order. */
function ids(rows: readonly Record<string, unknown>[]): number[] {
  return rows.map((r) => Number(r["id"]));
}

// ─── seed ───────────────────────────────────────────────────────────────────

export async function seed(): Promise<void> {
  const url = assertSeedAllowed(process.env as Record<string, string | undefined>);
  const sql = getSeedDb(url);

  // ── clear all tables (child tables first) ─────────────────────────────

  logger.info("Clearing existing data...");

  await sql`DELETE FROM order_status_history`;
  await sql`DELETE FROM order_item_extras`;
  await sql`DELETE FROM order_items`;
  await sql`DELETE FROM orders`;
  await sql`DELETE FROM loyalty_transactions`;
  await sql`DELETE FROM notifications`;
  await sql`DELETE FROM reviews`;
  await sql`DELETE FROM promo_codes`;
  await sql`DELETE FROM saved_addresses`;
  await sql`DELETE FROM product_extras`;
  await sql`DELETE FROM product_variants`;
  await sql`DELETE FROM products`;
  await sql`DELETE FROM categories`;
  await sql`DELETE FROM audit_logs`;
  await sql`DELETE FROM users`;

  // ── reset sequences ──────────────────────────────────────────────────

  await sql`ALTER SEQUENCE users_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE categories_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE products_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE product_variants_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE product_extras_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE orders_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE order_items_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE order_item_extras_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE order_status_history_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE promo_codes_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE reviews_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE saved_addresses_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE notifications_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE loyalty_transactions_id_seq RESTART WITH 1`;
  await sql`ALTER SEQUENCE audit_logs_id_seq RESTART WITH 1`;

  logger.info("Seeding Burger Republic...");
  const now = new Date().toISOString();

  // ═══════════════════════════════════════════════════════════════════════
  // CATEGORIES (4)
  // ═══════════════════════════════════════════════════════════════════════

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const catRows: any[] = await sql`
    INSERT INTO categories (name, description, sort_order) VALUES
    ('Burgers', 'Handcrafted premium burgers', 1),
    ('Sides', 'Fries, rings, and more', 2),
    ('Shakes', 'Thick milkshakes', 3),
    ('Kids Meals', 'Smaller portions for kids', 4)
    RETURNING id
  `;
  const catIds = ids(catRows);
  const catBurgers = catIds[0]!;
  const catSides = catIds[1]!;
  const catShakes = catIds[2]!;
  const catKids = catIds[3]!;

  // ═══════════════════════════════════════════════════════════════════════
  // PRODUCTS (10)
  // ═══════════════════════════════════════════════════════════════════════

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const prodRows: any[] = await sql`
    INSERT INTO products (category_id, name, description, image_url, allergens, nutritional_info) VALUES
    (${catBurgers}, 'Classic Cheeseburger', '100% British beef patty, mature cheddar, lettuce, tomato, house sauce',
     ${IMAGE_URLS.classic_cheeseburger!}, ${sql.json(["milk", "gluten", "eggs"])},
     ${sql.json({ calories: 650, protein_grams: 35, carbs_grams: 44, fat_grams: 38, fibre_grams: 2, salt_grams: 2.4 })}),
    (${catBurgers}, 'Double Stack', 'Two 4oz British beef patties, double cheese, caramelised onions, gherkins',
     ${IMAGE_URLS.double_stacker!}, ${sql.json(["milk", "gluten", "eggs"])},
     ${sql.json({ calories: 950, protein_grams: 52, carbs_grams: 46, fat_grams: 58, fibre_grams: 2, salt_grams: 3.2 })}),
    (${catBurgers}, 'Mushroom Swiss', 'Beef patty, sautéed mushrooms, Swiss cheese, garlic mayo',
     ${IMAGE_URLS.mushroom_swiss!}, ${sql.json(["milk", "gluten", "eggs"])},
     ${sql.json({ calories: 720, protein_grams: 38, carbs_grams: 42, fat_grams: 42, fibre_grams: 3, salt_grams: 2.6 })}),
    (${catBurgers}, 'Veggie Stack', 'Plant-based patty, smashed avocado, tomato, red onion, vegan mayo',
     ${IMAGE_URLS.veggie_burger!}, ${sql.json(["gluten", "soy"])},
     ${sql.json({ calories: 520, protein_grams: 22, carbs_grams: 48, fat_grams: 28, fibre_grams: 6, salt_grams: 1.8 })}),
    (${catSides}, 'Cheesy Fries', 'Crispy skin-on fries topped with melted cheese sauce and spring onions',
     ${IMAGE_URLS.loaded_fries!}, ${sql.json(["milk"])},
     ${sql.json({ calories: 480, protein_grams: 12, carbs_grams: 52, fat_grams: 26, fibre_grams: 4, salt_grams: 1.6 })}),
    (${catSides}, 'Onion Rings', 'Thick-cut beer-battered onion rings, served with smoky BBQ dip',
     ${IMAGE_URLS.onion_rings!}, ${sql.json(["gluten", "eggs"])},
     ${sql.json({ calories: 380, protein_grams: 6, carbs_grams: 44, fat_grams: 22, fibre_grams: 3, salt_grams: 1.2 })}),
    (${catSides}, 'Sweet Potato Fries', 'Crispy sweet potato fries with chipotle mayo dip',
     ${IMAGE_URLS.sweet_potato_fries!}, ${sql.json([])},
     ${sql.json({ calories: 340, protein_grams: 4, carbs_grams: 48, fat_grams: 16, fibre_grams: 5, salt_grams: 0.9 })}),
    (${catShakes}, 'Chocolate Shake', 'Thick Belgian chocolate shake topped with whipped cream',
     ${IMAGE_URLS.chocolate_shake!}, ${sql.json(["milk"])},
     ${sql.json({ calories: 580, protein_grams: 14, carbs_grams: 72, fat_grams: 26, fibre_grams: 1, salt_grams: 0.6 })}),
    (${catShakes}, 'Strawberry Shake', 'Fresh strawberry shake with whipped cream and strawberry syrup',
     ${IMAGE_URLS.strawberry_shake!}, ${sql.json(["milk"])},
     ${sql.json({ calories: 520, protein_grams: 12, carbs_grams: 68, fat_grams: 22, fibre_grams: 1, salt_grams: 0.5 })}),
    (${catKids}, 'Jr. Burger Meal', 'Smaller beef patty, cheese, ketchup, served with fries and a drink',
     ${IMAGE_URLS.kids_burger!}, ${sql.json(["milk", "gluten"])},
     ${sql.json({ calories: 450, protein_grams: 22, carbs_grams: 40, fat_grams: 24, fibre_grams: 2, salt_grams: 1.5 })})
    RETURNING id
  `;
  const prodIds = ids(prodRows);
  const pidClassic = prodIds[0]!;
  const pidDouble = prodIds[1]!;
  const pidMushroom = prodIds[2]!;
  const pidVeggie = prodIds[3]!;
  const pidCheesyFries = prodIds[4]!;
  const pidOnionRings = prodIds[5]!;
  const pidSweetPotato = prodIds[6]!;
  const pidChocShake = prodIds[7]!;
  const pidStrawShake = prodIds[8]!;
  const pidKids = prodIds[9]!;

  // ═══════════════════════════════════════════════════════════════════════
  // PRODUCT VARIANTS
  // ═══════════════════════════════════════════════════════════════════════

  await sql`
    INSERT INTO product_variants (product_id, name, price) VALUES
    -- Burgers 1-4: Single / Double
    (${pidClassic}, 'Single', 8.99),
    (${pidClassic}, 'Double', 12.49),
    (${pidDouble}, 'Single', 8.99),
    (${pidDouble}, 'Double', 12.49),
    (${pidMushroom}, 'Single', 8.99),
    (${pidMushroom}, 'Double', 12.49),
    (${pidVeggie}, 'Single', 8.99),
    (${pidVeggie}, 'Double', 12.49),
    -- Cheesy Fries: Regular / Large
    (${pidCheesyFries}, 'Regular', 5.49),
    (${pidCheesyFries}, 'Large', 7.49),
    -- Onion Rings: Regular / Large
    (${pidOnionRings}, 'Regular', 4.99),
    (${pidOnionRings}, 'Large', 6.99),
    -- Sweet Potato Fries: Regular / Large
    (${pidSweetPotato}, 'Regular', 4.99),
    (${pidSweetPotato}, 'Large', 6.99),
    -- Shakes: Regular / Large
    (${pidChocShake}, 'Regular', 4.99),
    (${pidChocShake}, 'Large', 6.49),
    (${pidStrawShake}, 'Regular', 4.99),
    (${pidStrawShake}, 'Large', 6.49),
    -- Kids Meal: Standard
    (${pidKids}, 'Standard', 6.99)
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // PRODUCT EXTRAS (for burger products 1-4 only — NO bacon)
  // ═══════════════════════════════════════════════════════════════════════

  await sql`
    INSERT INTO product_extras (product_id, name, price) VALUES
    (${pidClassic}, 'Extra Patty', 2.50),
    (${pidClassic}, 'Extra Cheese', 1.00),
    (${pidClassic}, 'Avocado', 1.50),
    (${pidClassic}, 'Fried Egg', 1.50),
    (${pidDouble}, 'Extra Patty', 2.50),
    (${pidDouble}, 'Extra Cheese', 1.00),
    (${pidDouble}, 'Avocado', 1.50),
    (${pidDouble}, 'Fried Egg', 1.50),
    (${pidMushroom}, 'Extra Patty', 2.50),
    (${pidMushroom}, 'Extra Cheese', 1.00),
    (${pidMushroom}, 'Avocado', 1.50),
    (${pidMushroom}, 'Fried Egg', 1.50),
    (${pidVeggie}, 'Extra Patty', 2.50),
    (${pidVeggie}, 'Extra Cheese', 1.00),
    (${pidVeggie}, 'Avocado', 1.50),
    (${pidVeggie}, 'Fried Egg', 1.50)
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // USERS (6)
  // ═══════════════════════════════════════════════════════════════════════

  const pwh = hashPasswordSync("password123");

  const users = [
    { email: "admin@burgerrepublic.com", name: "Admin User", password_hash: pwh, phone: null as string | null, role: "superadmin" as string, loyalty_points: 0, marketing_opt_in: false, birthday: null as string | null, referral_code: null as string | null },
    { email: "owner@burgerrepublic.com", name: "Tom Baker", password_hash: pwh, phone: null as string | null, role: "merchant" as string, loyalty_points: 0, marketing_opt_in: false, birthday: null as string | null, referral_code: null as string | null },
    { email: "alice@example.com", name: "Alice Smith", password_hash: pwh, phone: null as string | null, role: "customer" as string, loyalty_points: 150, marketing_opt_in: true, birthday: null as string | null, referral_code: null as string | null },
    { email: "bob@example.com", name: "Bob Jones", password_hash: pwh, phone: null as string | null, role: "customer" as string, loyalty_points: 0, marketing_opt_in: false, birthday: null as string | null, referral_code: null as string | null },
    { email: "carol@example.com", name: "Carol Brown", password_hash: pwh, phone: null as string | null, role: "customer" as string, loyalty_points: 300, marketing_opt_in: true, birthday: null as string | null, referral_code: null as string | null },
    { email: "eve@example.com", name: "Eve Davies", password_hash: pwh, phone: null as string | null, role: "customer" as string, loyalty_points: 0, marketing_opt_in: true, birthday: null as string | null, referral_code: "EVE10" as string | null },
  ];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const userRows: any[] = await sql`
    INSERT INTO users ${sql(
      users,
      "email",
      "name",
      "password_hash",
      "phone",
      "role",
      "loyalty_points",
      "marketing_opt_in",
      "birthday",
      "referral_code",
    )}
    RETURNING id, email
  `;
  const uidByEmail: Record<string, number> = {};
  for (const r of userRows) {
    uidByEmail[String(r["email"])] = Number(r["id"]);
  }
  const uidAdmin = uidByEmail["admin@burgerrepublic.com"]!;
  const uidMerchant = uidByEmail["owner@burgerrepublic.com"]!;
  const uidAlice = uidByEmail["alice@example.com"]!;
  const uidBob = uidByEmail["bob@example.com"]!;
  const uidCarol = uidByEmail["carol@example.com"]!;
  const uidEve = uidByEmail["eve@example.com"]!;

  // ═══════════════════════════════════════════════════════════════════════
  // PROMO CODES (3)
  // ═══════════════════════════════════════════════════════════════════════

  await sql`
    INSERT INTO promo_codes (code, discount_type, discount_value, min_order_amount, max_uses, current_uses, is_first_order_only, starts_at, expires_at) VALUES
    ('WELCOME10', 'percentage', 10, 10, 100, 0, TRUE, '2025-01-01', '2027-12-31'),
    ('FREESHAKE', 'fixed', 4.99, 15, NULL, 0, FALSE, '2025-01-01', '2027-12-31'),
    ('BURGER20', 'percentage', 20, 20, NULL, 0, FALSE, '2025-01-01', '2027-12-31')
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // SAVED ADDRESSES
  // ═══════════════════════════════════════════════════════════════════════

  await sql`
    INSERT INTO saved_addresses (user_id, label, address_line, city, postcode, is_default) VALUES
    (${uidAlice}, 'Home', '42 High Street', 'Manchester', 'M1 1AA', TRUE),
    (${uidAlice}, 'Work', '88 Deansgate', 'Manchester', 'M3 2GQ', FALSE),
    (${uidBob}, 'Home', '15 Princes Street', 'Edinburgh', 'EH2 2AN', TRUE)
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // SAMPLE ORDERS (3)
  // ═══════════════════════════════════════════════════════════════════════

  // Order 1 — Alice: Classic Cheeseburger Single + Cheesy Fries Regular + Chocolate Shake Regular
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [order1Row]: any[] = await sql`
    INSERT INTO orders (user_id, order_type, status, subtotal, delivery_fee, tax, discount, total, currency, delivery_address, created_at, updated_at) VALUES
    (${uidAlice}, 'delivery', 'completed', 19.47, 0, 0, 0, 19.47, 'GBP',
     ${sql.json({ label: "Home", address_line: "42 High Street", city: "Manchester", postcode: "M1 1AA" })},
     '2025-07-15 19:30:00+01', '2025-07-15 20:15:00+01')
    RETURNING id
  `;
  const order1Id = Number(order1Row["id"]);

  // Order 2 — Bob: Double Stack Double + Onion Rings Large
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [order2Row]: any[] = await sql`
    INSERT INTO orders (user_id, order_type, status, subtotal, delivery_fee, tax, discount, total, currency, delivery_address, created_at, updated_at) VALUES
    (${uidBob}, 'delivery', 'preparing', 19.48, 0, 0, 0, 19.48, 'GBP',
     ${sql.json({ label: "Home", address_line: "15 Princes Street", city: "Edinburgh", postcode: "EH2 2AN" })},
     '2025-07-20 12:00:00+01', '2025-07-20 12:05:00+01')
    RETURNING id
  `;
  const order2Id = Number(order2Row["id"]);

  // Order 3 — Carol: Veggie Stack Single + Sweet Potato Fries Regular (collection)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [order3Row]: any[] = await sql`
    INSERT INTO orders (user_id, order_type, status, subtotal, delivery_fee, tax, discount, total, currency, created_at, updated_at) VALUES
    (${uidCarol}, 'collection', 'pending', 13.98, 0, 0, 0, 13.98, 'GBP', ${now}, ${now})
    RETURNING id
  `;
  const order3Id = Number(order3Row["id"]);

  // ═══════════════════════════════════════════════════════════════════════
  // ORDER ITEMS
  // ═══════════════════════════════════════════════════════════════════════

  // Order 1 items (3)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const order1ItemRows: any[] = await sql`
    INSERT INTO order_items (order_id, product_id, product_name, variant_name, quantity, unit_price) VALUES
    (${order1Id}, ${pidClassic}, 'Classic Cheeseburger', 'Single', 1, 8.99),
    (${order1Id}, ${pidCheesyFries}, 'Cheesy Fries', 'Regular', 1, 5.49),
    (${order1Id}, ${pidChocShake}, 'Chocolate Shake', 'Regular', 1, 4.99)
    RETURNING id, product_id
  `;
  const oi1IdClassic = Number(
    order1ItemRows.find(
      (r: Record<string, unknown>) => Number(r["product_id"]) === pidClassic,
    )!["id"],
  );

  // Order 2 items (2)
  await sql`
    INSERT INTO order_items (order_id, product_id, product_name, variant_name, quantity, unit_price) VALUES
    (${order2Id}, ${pidDouble}, 'Double Stack', 'Double', 1, 12.49),
    (${order2Id}, ${pidOnionRings}, 'Onion Rings', 'Large', 1, 6.99)
  `;

  // Order 3 items (2)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const order3ItemRows: any[] = await sql`
    INSERT INTO order_items (order_id, product_id, product_name, variant_name, quantity, unit_price) VALUES
    (${order3Id}, ${pidVeggie}, 'Veggie Stack', 'Single', 1, 8.99),
    (${order3Id}, ${pidSweetPotato}, 'Sweet Potato Fries', 'Regular', 1, 4.99)
    RETURNING id, product_id
  `;
  const oi3IdVeggie = Number(
    order3ItemRows.find(
      (r: Record<string, unknown>) => Number(r["product_id"]) === pidVeggie,
    )!["id"],
  );

  // ═══════════════════════════════════════════════════════════════════════
  // ORDER ITEM EXTRAS
  // ═══════════════════════════════════════════════════════════════════════

  // Order 1: Extra Cheese on Classic Cheeseburger
  await sql`
    INSERT INTO order_item_extras (order_item_id, product_extra_id, name, price) VALUES
    (${oi1IdClassic}, 2, 'Extra Cheese', 1.00)
  `;

  // Order 3: Avocado on Veggie Stack
  await sql`
    INSERT INTO order_item_extras (order_item_id, product_extra_id, name, price) VALUES
    (${oi3IdVeggie}, 3, 'Avocado', 1.50)
  `;

  // Update unit_price for items that have extras
  await sql`UPDATE order_items SET unit_price = 9.99 WHERE id = ${oi1IdClassic}`;
  await sql`UPDATE order_items SET unit_price = 10.49 WHERE id = ${oi3IdVeggie}`;

  // Update order totals with 20% VAT:
  // Order 1: subtotal 20.47, tax 4.09, total 24.56
  await sql`
    UPDATE orders SET subtotal = 20.47, tax = 4.09, total = 24.56
    WHERE id = ${order1Id}
  `;
  // Order 2: subtotal 19.48, tax 3.90, total 23.38
  await sql`
    UPDATE orders SET subtotal = 19.48, tax = 3.90, total = 23.38
    WHERE id = ${order2Id}
  `;
  // Order 3: subtotal 15.48, tax 3.10, total 18.58
  await sql`
    UPDATE orders SET subtotal = 15.48, tax = 3.10, total = 18.58
    WHERE id = ${order3Id}
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // ORDER STATUS HISTORY
  // ═══════════════════════════════════════════════════════════════════════

  // Order 1: pending → completed
  await sql`
    INSERT INTO order_status_history (order_id, status, created_at) VALUES
    (${order1Id}, 'pending', '2025-07-15 19:30:00+01'),
    (${order1Id}, 'completed', '2025-07-15 20:15:00+01')
  `;

  // Order 2: pending → preparing
  await sql`
    INSERT INTO order_status_history (order_id, status, created_at) VALUES
    (${order2Id}, 'pending', '2025-07-20 12:00:00+01'),
    (${order2Id}, 'preparing', '2025-07-20 12:05:00+01')
  `;

  // Order 3: pending (starts in pending, only initial row)
  await sql`
    INSERT INTO order_status_history (order_id, status, created_at) VALUES
    (${order3Id}, 'pending', ${now})
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // REVIEWS
  // ═══════════════════════════════════════════════════════════════════════

  await sql`
    INSERT INTO reviews (order_id, user_id, rating, comment) VALUES
    (${order1Id}, ${uidAlice}, 5, 'Best burger in Manchester! The Classic Cheeseburger was perfect.'),
    (${order2Id}, ${uidBob}, 4, 'Double Stack was massive and delicious. Onion rings were crispy.'),
    (${order3Id}, ${uidCarol}, 5, 'Love the Veggie Stack — great to have a proper plant-based option!')
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // NOTIFICATIONS
  // ═══════════════════════════════════════════════════════════════════════

  await sql`
    INSERT INTO notifications (user_id, title, body, type, order_id) VALUES
    (${uidAlice}, 'Order Delivered', 'Your order #1 has been delivered. Enjoy your Classic Cheeseburger!', 'order_delivered', ${order1Id}),
    (${uidAlice}, 'Welcome to Burger Republic!', 'Thanks for your first order. Use WELCOME10 for 10% off next time!', 'promo', NULL),
    (${uidBob}, 'Order Preparing', 'Your order #2 is being prepared — your Double Stack will be ready soon!', 'order_preparing', ${order2Id})
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // LOYALTY TRANSACTIONS
  // ═══════════════════════════════════════════════════════════════════════

  await sql`
    INSERT INTO loyalty_transactions (user_id, points, type, order_id, description) VALUES
    (${uidAlice}, 19, 'earn', ${order1Id}, 'Earned 19 points from order #1'),
    (${uidBob}, 19, 'earn', ${order2Id}, 'Earned 19 points from order #2'),
    (${uidCarol}, 14, 'earn', ${order3Id}, 'Earned 14 points from order #3')
  `;

  // ═══════════════════════════════════════════════════════════════════════
  // DONE
  // ═══════════════════════════════════════════════════════════════════════

  logger.info("Seed complete! Burger Republic database populated.");
  logger.info("  - 1 business: Burger Republic");
  logger.info("  - 4 categories");
  logger.info("  - 10 products with variants and extras");
  logger.info("  - 6 users (1 superadmin, 1 merchant, 4 customers)");
  logger.info("  - 3 promo codes");
  logger.info("  - 3 sample orders with items");
  logger.info("  - 3 addresses, 3 reviews, 3 notifications, 3 loyalty transactions");
  logger.info("  - ZERO bacon references");
  logger.info("");
  logger.info("Login credentials (all password: password123):");
  logger.info("  Superadmin: admin@burgerrepublic.com");
  logger.info("  Merchant:   owner@burgerrepublic.com");
  logger.info("  Customer:   alice@example.com / bob@example.com / carol@example.com / eve@example.com");
}

// ─── direct invocation (only when run as script, not imported) ──────────────

const isDirectInvocation =
  process.argv[1] !== undefined &&
  (process.argv[1].endsWith("seed.ts") || process.argv[1].endsWith("seed.js"));

if (isDirectInvocation) {
  seed()
    .then(() => process.exit(0))
    .catch((e) => {
      console.error("Seed failed:", e);
      process.exit(1);
    });
}
