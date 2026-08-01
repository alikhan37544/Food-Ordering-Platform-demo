// no-excuse-ok: any — seed file with explicit literal data, no external input
import { getDb, initDb, closeDb } from "./connection.js";
import { hashPasswordSync } from "../utils/password.js";
import { logger } from "../utils/logger.js";

function seed(): void {
  initDb();
  const db = getDb();

  logger.info("Clearing existing data...");
  db.exec(`
    DELETE FROM order_item_extras;
    DELETE FROM order_items;
    DELETE FROM orders;
    DELETE FROM reviews;
    DELETE FROM notifications;
    DELETE FROM loyalty_transactions;
    DELETE FROM saved_addresses;
    DELETE FROM product_extras;
    DELETE FROM product_variants;
    DELETE FROM products;
    DELETE FROM categories;
    DELETE FROM promo_codes;
    DELETE FROM audit_logs;
    DELETE FROM users;
    DELETE FROM businesses;
  `);

  logger.info("Seeding businesses...");

  // --- Business 1: Pizza Paradise ---
  db.prepare(
    `INSERT INTO businesses (id, name, slug, logo_url, primary_color, secondary_color, email, phone, address, opening_hours, delivery_radius_km, delivery_fee, free_delivery_threshold, min_order_amount, tax_rate)
     VALUES (1, 'Pizza Paradise', 'pizza-paradise', 'https://placehold.co/200x200/DC143C/FFFFFF?text=PP', '#DC143C', '#FFFFFF',
             'owner@pizzaparadise.com', '+1-555-0101', '123 Main St, New York, NY 10001',
             '{"mon":"09:00-22:00","tue":"09:00-22:00","wed":"09:00-22:00","thu":"09:00-22:00","fri":"09:00-23:00","sat":"10:00-23:00","sun":"10:00-21:00"}',
             5, 3.00, 25.00, 10.00, 8.00)`,
  ).run();

  // --- Business 2: Sushi Master ---
  db.prepare(
    `INSERT INTO businesses (id, name, slug, logo_url, primary_color, secondary_color, email, phone, address, opening_hours, delivery_radius_km, delivery_fee, free_delivery_threshold, min_order_amount, tax_rate)
     VALUES (2, 'Sushi Master', 'sushi-master', 'https://placehold.co/200x200/1a1a2e/FFFFFF?text=SM', '#1a1a2e', '#FFFFFF',
             'owner@sushimaster.com', '+1-555-0102', '456 Oak Ave, San Francisco, CA 94102',
             '{"mon":"11:00-21:00","tue":"11:00-21:00","wed":"11:00-21:00","thu":"11:00-21:00","fri":"11:00-22:00","sat":"12:00-22:00","sun":"12:00-20:00"}',
             3, 5.00, 35.00, 15.00, 10.00)`,
  ).run();

  // --- Business 3: Burger Joint ---
  db.prepare(
    `INSERT INTO businesses (id, name, slug, logo_url, primary_color, secondary_color, email, phone, address, opening_hours, delivery_radius_km, delivery_fee, free_delivery_threshold, min_order_amount, tax_rate)
     VALUES (3, 'Burger Joint', 'burger-joint', 'https://placehold.co/200x200/FF6B00/000000?text=BJ', '#FF6B00', '#000000',
             'owner@burgerjoint.com', '+1-555-0103', '789 Pine Rd, Austin, TX 73301',
             '{"mon":"10:00-22:00","tue":"10:00-22:00","wed":"10:00-22:00","thu":"10:00-22:00","fri":"10:00-23:00","sat":"10:00-23:00","sun":"10:00-22:00"}',
             4, 2.00, 20.00, 8.00, 7.00)`,
  ).run();

  // --- Categories: Pizza Paradise ---
  logger.info("Seeding categories...");
  const catStmt = db.prepare(
    "INSERT INTO categories (id, business_id, name, description, sort_order) VALUES (?, ?, ?, ?, ?)",
  );
  catStmt.run(1, 1, "Classic Pizzas", "Traditional Italian pizzas", 1);
  catStmt.run(2, 1, "Specialty Pizzas", "Our signature creations", 2);
  catStmt.run(3, 1, "Pasta", "Fresh handmade pasta dishes", 3);
  catStmt.run(4, 1, "Salads", "Fresh garden salads", 4);
  catStmt.run(5, 1, "Drinks & Desserts", "Beverages and sweet treats", 5);

  // --- Categories: Sushi Master ---
  catStmt.run(6, 2, "Rolls", "Classic and specialty maki rolls", 1);
  catStmt.run(7, 2, "Nigiri & Sashimi", "Fresh fish over seasoned rice", 2);
  catStmt.run(8, 2, "Ramen", "Japanese noodle soups", 3);
  catStmt.run(9, 2, "Appetizers", "Starters and small plates", 4);
  catStmt.run(10, 2, "Drinks", "Japanese beverages", 5);

  // --- Categories: Burger Joint ---
  catStmt.run(11, 3, "Burgers", "Handcrafted premium burgers", 1);
  catStmt.run(12, 3, "Sides", "Fries, rings, and more", 2);
  catStmt.run(13, 3, "Shakes", "Thick milkshakes", 3);
  catStmt.run(14, 3, "Kids Meals", "Smaller portions for kids", 4);

  // --- Products: Pizza Paradise ---
  logger.info("Seeding products...");
  const prodStmt = db.prepare(
    `INSERT INTO products (id, business_id, category_id, name, description, allergens, nutritional_info)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  prodStmt.run(
    1, 1, 1, "Margherita",
    "Classic tomato sauce, fresh mozzarella, and basil on our signature thin crust",
    '["dairy","gluten"]',
    '{"calories":850,"protein":"32g","carbs":"95g","fat":"35g"}',
  );
  prodStmt.run(
    2, 1, 1, "Pepperoni",
    "Loaded with premium pepperoni and melted mozzarella cheese",
    '["dairy","gluten"]',
    '{"calories":980,"protein":"38g","carbs":"90g","fat":"42g"}',
  );
  prodStmt.run(
    3, 1, 2, "BBQ Chicken",
    "Grilled chicken, BBQ sauce, red onions, and cilantro on artisan crust",
    '["dairy","gluten"]',
    '{"calories":920,"protein":"42g","carbs":"88g","fat":"38g"}',
  );
  prodStmt.run(
    4, 1, 2, "Vegetarian Supreme",
    "Bell peppers, mushrooms, olives, onions, tomatoes, and artichokes",
    '["dairy","gluten"]',
    '{"calories":780,"protein":"28g","carbs":"92g","fat":"30g"}',
  );
  prodStmt.run(
    5, 1, 3, "Spaghetti Bolognese",
    "Homemade pasta with rich meat sauce and parmesan",
    '["dairy","gluten","egg"]',
    '{"calories":720,"protein":"35g","carbs":"85g","fat":"28g"}',
  );
  prodStmt.run(
    6, 1, 3, "Fettuccine Alfredo",
    "Creamy parmesan sauce with fettuccine and garlic bread",
    '["dairy","gluten","egg"]',
    '{"calories":890,"protein":"28g","carbs":"80g","fat":"48g"}',
  );
  prodStmt.run(
    7, 1, 4, "Caesar Salad",
    "Romaine lettuce, croutons, parmesan, and house Caesar dressing",
    '["dairy","gluten"]',
    '{"calories":380,"protein":"18g","carbs":"25g","fat":"22g"}',
  );
  prodStmt.run(
    8, 1, 5, "Tiramisu",
    "Layers of espresso-soaked ladyfingers with mascarpone cream",
    '["dairy","gluten","egg"]',
    '{"calories":450,"protein":"8g","carbs":"52g","fat":"24g"}',
  );
  prodStmt.run(
    9, 1, 5, "Italian Soda",
    "Sparkling water with choice of flavored syrup",
    '[]',
    '{"calories":120,"protein":"0g","carbs":"30g","fat":"0g"}',
  );

  // --- Products: Sushi Master ---
  prodStmt.run(
    10, 2, 6, "California Roll",
    "Crab, avocado, cucumber wrapped in seasoned rice and nori",
    '["shellfish","gluten"]',
    '{"calories":350,"protein":"14g","carbs":"48g","fat":"10g"}',
  );
  prodStmt.run(
    11, 2, 6, "Dragon Roll",
    "Shrimp tempura, avocado, topped with eel and sweet sauce",
    '["shellfish","gluten","egg"]',
    '{"calories":480,"protein":"22g","carbs":"55g","fat":"18g"}',
  );
  prodStmt.run(
    12, 2, 6, "Spicy Tuna Roll",
    "Fresh tuna with spicy mayo and cucumber",
    '["fish","gluten"]',
    '{"calories":320,"protein":"20g","carbs":"42g","fat":"12g"}',
  );
  prodStmt.run(
    13, 2, 7, "Salmon Nigiri (2pc)",
    "Fresh Atlantic salmon over seasoned sushi rice",
    '["fish"]',
    '{"calories":180,"protein":"14g","carbs":"28g","fat":"4g"}',
  );
  prodStmt.run(
    14, 2, 7, "Tuna Sashimi (5pc)",
    "Premium bluefin tuna sliced to perfection",
    '["fish"]',
    '{"calories":200,"protein":"32g","carbs":"0g","fat":"8g"}',
  );
  prodStmt.run(
    15, 2, 8, "Tonkotsu Ramen",
    "Rich pork bone broth with chashu, soft egg, and noodles",
    '["gluten","egg","soy"]',
    '{"calories":720,"protein":"38g","carbs":"68g","fat":"32g"}',
  );
  prodStmt.run(
    16, 2, 8, "Miso Ramen",
    "Fermented soybean broth with corn, butter, and bean sprouts",
    '["gluten","soy","dairy"]',
    '{"calories":680,"protein":"30g","carbs":"72g","fat":"28g"}',
  );
  prodStmt.run(
    17, 2, 9, "Edamame",
    "Steamed soybeans with sea salt",
    '["soy"]',
    '{"calories":180,"protein":"16g","carbs":"14g","fat":"8g"}',
  );
  prodStmt.run(
    18, 2, 10, "Matcha Latte",
    "Ceremonial grade matcha with steamed milk",
    '["dairy"]',
    '{"calories":180,"protein":"8g","carbs":"22g","fat":"6g"}',
  );

  // --- Products: Burger Joint ---
  prodStmt.run(
    19, 3, 11, "Classic Cheeseburger",
    '6oz Angus beef patty, cheddar, lettuce, tomato, pickles, and special sauce',
    '["dairy","gluten","egg"]',
    '{"calories":750,"protein":"42g","carbs":"48g","fat":"42g"}',
  );
  prodStmt.run(
    20, 3, 11, "Bacon Double Stack",
    "Two 4oz patties, double bacon, American cheese, caramelized onions",
    '["dairy","gluten","egg"]',
    '{"calories":1100,"protein":"68g","carbs":"52g","fat":"68g"}',
  );
  prodStmt.run(
    21, 3, 11, "Mushroom Swiss Burger",
    "Angus beef, sautéed mushrooms, Swiss cheese, garlic aioli",
    '["dairy","gluten","egg"]',
    '{"calories":820,"protein":"45g","carbs":"45g","fat":"48g"}',
  );
  prodStmt.run(
    22, 3, 11, "Veggie Burger",
    "House-made black bean and quinoa patty, avocado, sprouts",
    '["gluten","soy"]',
    '{"calories":580,"protein":"24g","carbs":"62g","fat":"22g"}',
  );
  prodStmt.run(
    23, 3, 12, "Loaded Fries",
    "Crispy fries topped with cheese sauce, bacon bits, and green onions",
    '["dairy"]',
    '{"calories":620,"protein":"14g","carbs":"58g","fat":"36g"}',
  );
  prodStmt.run(
    24, 3, 12, "Onion Rings",
    "Beer-battered thick-cut onion rings with chipotle ranch",
    '["dairy","gluten","egg"]',
    '{"calories":480,"protein":"8g","carbs":"52g","fat":"26g"}',
  );
  prodStmt.run(
    25, 3, 12, "Sweet Potato Fries",
    "Crispy sweet potato fries with maple aioli dip",
    '[]',
    '{"calories":420,"protein":"4g","carbs":"58g","fat":"18g"}',
  );
  prodStmt.run(
    26, 3, 13, "Chocolate Shake",
    "Thick chocolate shake with whipped cream and cherry",
    '["dairy"]',
    '{"calories":680,"protein":"12g","carbs":"88g","fat":"30g"}',
  );
  prodStmt.run(
    27, 3, 13, "Strawberry Shake",
    "Real strawberry shake with whipped cream",
    '["dairy"]',
    '{"calories":620,"protein":"10g","carbs":"82g","fat":"26g"}',
  );

  // --- Product Variants (sizes) ---
  logger.info("Seeding product variants...");
  const varStmt = db.prepare(
    "INSERT INTO product_variants (id, product_id, name, price) VALUES (?, ?, ?, ?)",
  );
  let vid = 0;
  const v = (pid: number, name: string, price: number) => {
    vid++;
    varStmt.run(vid, pid, name, price);
  };

  // Pizza variants (sizes)
  for (const pid of [1, 2, 3, 4]) {
    v(pid, "Small (10\")", 9.99);
    v(pid, "Medium (12\")", 12.99);
    v(pid, "Large (14\")", 15.99);
  }
  // Pasta variants
  v(5, "Regular", 11.99);
  v(5, "Large", 14.99);
  v(6, "Regular", 12.99);
  v(6, "Large", 15.99);
  // Salad
  v(7, "Regular", 7.99);
  v(7, "Large", 10.99);
  // Desserts
  v(8, "Single", 6.99);
  v(9, "Regular", 3.49);
  v(9, "Large", 4.99);

  // Sushi variants
  for (const pid of [10, 11, 12]) {
    v(pid, "6 Pieces", 8.99);
    v(pid, "8 Pieces", 10.99);
  }
  v(13, "2 Pieces", 5.99);
  v(14, "5 Pieces", 12.99);
  v(15, "Regular", 13.99);
  v(16, "Regular", 12.99);
  v(17, "Regular", 4.99);
  v(18, "Regular", 4.49);
  v(18, "Large", 5.49);

  // Burger variants
  for (const pid of [19, 20, 21]) {
    v(pid, "Single", 8.99);
    v(pid, "Double", 11.99);
  }
  v(22, "Regular", 9.49);
  v(23, "Regular", 5.99);
  v(23, "Large", 7.99);
  v(24, "Regular", 4.99);
  v(25, "Regular", 3.99);
  v(25, "Large", 5.49);
  v(26, "Small", 4.99);
  v(26, "Large", 6.99);
  v(27, "Small", 4.99);
  v(27, "Large", 6.99);

  // --- Product Extras ---
  logger.info("Seeding product extras...");
  const extStmt = db.prepare(
    "INSERT INTO product_extras (id, product_id, name, price, is_required) VALUES (?, ?, ?, ?, ?)",
  );
  let eid = 0;
  const e = (pid: number, name: string, price: number, req = false) => {
    eid++;
    extStmt.run(eid, pid, name, price, req ? 1 : 0);
  };

  // Pizza extras
  for (const pid of [1, 2, 3, 4]) {
    e(pid, "Extra Cheese", 1.50);
    e(pid, "Pepperoni", 2.00);
    e(pid, "Mushrooms", 1.50);
    e(pid, "Olives", 1.00);
  }
  // Ramen extras
  for (const pid of [15, 16]) {
    e(pid, "Extra Chashu", 3.00);
    e(pid, "Soft Boiled Egg", 1.50);
    e(pid, "Extra Noodles", 2.00);
  }
  // Burger extras
  for (const pid of [19, 20, 21, 22]) {
    e(pid, "Extra Patty", 3.00);
    e(pid, "Bacon", 2.00);
    e(pid, "Avocado", 1.50);
    e(pid, "Fried Egg", 1.50);
  }

  // --- Promo Codes ---
  logger.info("Seeding promo codes...");
  const promoStmt = db.prepare(
    `INSERT INTO promo_codes (business_id, code, discount_type, discount_value, min_order_amount, max_uses, is_first_order_only, starts_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  promoStmt.run(1, "WELCOME10", "percentage", 10, 15, 100, 0, "2024-01-01", "2027-12-31");
  promoStmt.run(1, "FREESHIP", "fixed", 3, 15, null, 0, "2024-01-01", "2027-12-31");
  promoStmt.run(1, "PIZZA20", "percentage", 20, 25, 50, 0, "2024-06-01", "2027-12-31");
  promoStmt.run(2, "SUSHI15", "percentage", 15, 20, 100, 0, "2024-01-01", "2027-12-31");
  promoStmt.run(2, "FIRSTORDER", "percentage", 25, 20, null, 1, "2024-01-01", "2027-12-31");
  promoStmt.run(3, "BURGER5", "fixed", 5, 15, 200, 0, "2024-01-01", "2027-12-31");
  promoStmt.run(3, "FREESHAKE", "fixed", 5, 20, null, 0, "2024-06-01", "2027-12-31");
  promoStmt.run(3, "SUMMER20", "percentage", 20, 25, 50, 0, "2024-06-01", "2027-12-31");

  // --- Users ---
  logger.info("Seeding users...");
  const userStmt = db.prepare(
    `INSERT INTO users (id, business_id, email, name, password_hash, phone, role, loyalty_points, marketing_opt_in, birthday, referral_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  let uid = 0;

  // Superadmin
  uid++;
  userStmt.run(
    uid, null, "admin@platform.com", "Admin User",
    hashPasswordSync("password123"), "+1-555-0000", "superadmin",
    500, 1, "1985-03-15", "REF-ADMIN",
  );

  // Pizza Paradise merchant
  uid++;
  userStmt.run(
    uid, 1, "owner@pizzaparadise.com", "Marco Rossi",
    hashPasswordSync("password123"), "+1-555-0111", "merchant",
    200, 1, "1980-07-22", "REF-PIZZA",
  );

  // Sushi Master merchant
  uid++;
  userStmt.run(
    uid, 2, "owner@sushimaster.com", "Yuki Tanaka",
    hashPasswordSync("password123"), "+1-555-0222", "merchant",
    300, 1, "1982-11-08", "REF-SUSHI",
  );

  // Burger Joint merchant
  uid++;
  userStmt.run(
    uid, 3, "owner@burgerjoint.com", "Jack Thompson",
    hashPasswordSync("password123"), "+1-555-0333", "merchant",
    150, 1, "1978-04-30", "REF-BURGER",
  );

  // Pizza customers
  uid++;
  userStmt.run(
    uid, null, "alice@example.com", "Alice Johnson",
    hashPasswordSync("password123"), "+1-555-1001", "customer",
    250, 1, "1990-05-15", "REF-A001",
  );
  uid++;
  userStmt.run(
    uid, null, "bob@example.com", "Bob Williams",
    hashPasswordSync("password123"), "+1-555-1002", "customer",
    120, 0, "1988-08-22", "REF-A002",
  );

  // Sushi customers
  uid++;
  userStmt.run(
    uid, null, "carol@example.com", "Carol Davis",
    hashPasswordSync("password123"), "+1-555-2001", "customer",
    350, 1, "1992-12-03", "REF-A003",
  );
  uid++;
  userStmt.run(
    uid, null, "dave@example.com", "Dave Brown",
    hashPasswordSync("password123"), "+1-555-2002", "customer",
    80, 0, "1987-02-17", "REF-A004",
  );

  // Burger customers
  uid++;
  userStmt.run(
    uid, null, "eve@example.com", "Eve Martinez",
    hashPasswordSync("password123"), "+1-555-3001", "customer",
    180, 1, "1995-06-28", "REF-A005",
  );
  uid++;
  userStmt.run(
    uid, null, "frank@example.com", "Frank Wilson",
    hashPasswordSync("password123"), "+1-555-3002", "customer",
    50, 0, "1993-09-14", "REF-A006",
  );

  // --- Sample Orders ---
  logger.info("Seeding sample orders...");
  const orderStmt = db.prepare(
    `INSERT INTO orders (business_id, user_id, order_type, status, subtotal, delivery_fee, tax, discount, total, delivery_address, notes, promo_code, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  // Order 1: Pizza Paradise — Alice, completed
  orderStmt.run(
    1, 5, "delivery", "completed",
    27.98, 0, 2.24, 2.80, 27.42,
    '{"label":"Home","address":"100 Park Ave, NY","city":"New York","postcode":"10001"}',
    "No olives please", "WELCOME10",
    "2024-06-15 19:30:00", "2024-06-15 20:15:00",
  );

  // Order 2: Pizza Paradise — Bob, delivered
  orderStmt.run(
    1, 6, "delivery", "delivered",
    15.99, 3.00, 1.52, 0, 20.51,
    '{"label":"Work","address":"200 Broadway, NY","city":"New York","postcode":"10002"}',
    null, null,
    "2024-06-16 12:00:00", "2024-06-16 12:45:00",
  );

  // Order 3: Pizza Paradise — Alice, collection, completed
  orderStmt.run(
    1, 5, "collection", "completed",
    12.99, 0, 1.04, 0, 14.03,
    null, null, null,
    "2024-06-17 18:00:00", "2024-06-17 18:30:00",
  );

  // Order 4: Sushi Master — Carol, completed
  orderStmt.run(
    2, 7, "delivery", "completed",
    32.96, 0, 3.30, 4.94, 31.32,
    '{"label":"Home","address":"300 Market St, SF","city":"San Francisco","postcode":"94102"}',
    null, "SUSHI15",
    "2024-06-18 19:00:00", "2024-06-18 19:50:00",
  );

  // Order 5: Sushi Master — Dave, delivered
  orderStmt.run(
    2, 8, "delivery", "delivered",
    21.98, 5.00, 2.70, 0, 29.68,
    '{"label":"Home","address":"400 Mission St, SF","city":"San Francisco","postcode":"94103"}',
    "Extra soy sauce please", null,
    "2024-06-19 13:00:00", "2024-06-19 13:40:00",
  );

  // Order 6: Burger Joint — Eve, completed
  orderStmt.run(
    3, 9, "delivery", "completed",
    26.98, 0, 1.89, 2.00, 26.87,
    '{"label":"Home","address":"500 Congress Ave, Austin","city":"Austin","postcode":"73301"}',
    null, "BURGER5",
    "2024-06-20 18:30:00", "2024-06-20 19:10:00",
  );

  // Order 7: Burger Joint — Frank, collection, completed
  orderStmt.run(
    3, 10, "collection", "completed",
    17.97, 0, 1.26, 0, 19.23,
    null, "No pickles on burger", null,
    "2024-06-21 12:00:00", "2024-06-21 12:30:00",
  );

  // Order 8: Burger Joint — Eve, delivered, delivered
  orderStmt.run(
    3, 9, "delivery", "delivered",
    23.97, 0, 1.68, 4.79, 20.86,
    '{"label":"Home","address":"500 Congress Ave, Austin","city":"Austin","postcode":"73301"}',
    null, "SUMMER20",
    "2024-06-22 19:00:00", "2024-06-22 19:35:00",
  );

  // --- Order Items ---
  logger.info("Seeding order items...");
  const oiStmt = db.prepare(
    `INSERT INTO order_items (order_id, product_id, product_variant_id, product_name, variant_name, quantity, unit_price)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  );

  // Order 1 items (Pizza: 1x Large Pepperoni + 1x Large Margherita with extras)
  // Pizza product IDs: 1=Margherita, 2=Pepperoni; vids: 1-3=Margherita, 4-6=Pepperoni
  oiStmt.run(1, 2, 6, "Pepperoni", "Large (14\")", 1, 15.99);
  oiStmt.run(1, 1, 3, "Margherita", "Large (14\")", 1, 15.99);

  // Order 2 items (1x Medium Pepperoni) — vid=5
  oiStmt.run(2, 2, 5, "Pepperoni", "Medium (12\")", 1, 12.99);

  // Order 3 items (1x Small Margherita) — vid=1
  oiStmt.run(3, 1, 1, "Margherita", "Small (10\")", 1, 9.99);

  // Order 4 items: Dragon Roll 8pc (product 11, vid 25), California Roll 8pc (product 10, vid 23), Edamame Regular (product 17, vid 32)
  oiStmt.run(4, 11, 25, "Dragon Roll", "8 Pieces", 1, 10.99);
  oiStmt.run(4, 10, 23, "California Roll", "8 Pieces", 1, 10.99);
  oiStmt.run(4, 17, 32, "Edamame", "Regular", 1, 4.99);

  // Order 5 items: Tonkotsu Ramen Regular (product 15, vid 30), Miso Ramen Regular (product 16, vid 31)
  oiStmt.run(5, 15, 30, "Tonkotsu Ramen", "Regular", 1, 13.99);
  oiStmt.run(5, 16, 31, "Miso Ramen", "Regular", 1, 12.99);

  // Order 6 items: Bacon Double Stack Double (product 20, vid 38), Onion Rings Regular (product 24, vid 44), Chocolate Shake Large (product 26, vid 48)
  oiStmt.run(6, 20, 38, "Bacon Double Stack", "Double", 1, 11.99);
  oiStmt.run(6, 24, 44, "Onion Rings", "Regular", 1, 4.99);
  oiStmt.run(6, 26, 48, "Chocolate Shake", "Large", 1, 6.99);

  // Order 7 items: Classic Cheeseburger Single (product 19, vid 35), Loaded Fries Large (product 23, vid 43)
  oiStmt.run(7, 19, 35, "Classic Cheeseburger", "Single", 1, 8.99);
  oiStmt.run(7, 23, 43, "Loaded Fries", "Large", 1, 7.99);

  // Order 8 items: Mushroom Swiss Burger Double (product 21, vid 40), Sweet Potato Fries Large (product 25, vid 46), Strawberry Shake Large (product 27, vid 50)
  oiStmt.run(8, 21, 40, "Mushroom Swiss Burger", "Double", 1, 11.99);
  oiStmt.run(8, 25, 46, "Sweet Potato Fries", "Large", 1, 5.49);
  oiStmt.run(8, 27, 50, "Strawberry Shake", "Large", 1, 6.99);

  // --- Order Item Extras (for Order 1: Margherita had extra cheese + pepperoni) ---
  const oieStmt = db.prepare(
    "INSERT INTO order_item_extras (order_item_id, product_extra_id, name, price) VALUES (?, ?, ?, ?)",
  );
  // Order 1 item 2 (Margherita): Extra Cheese + Pepperoni → +$3.50 in unit_price already
  // The unit_price in order_items already accounts for these. We record extras for reference.
  oieStmt.run(2, 1, "Extra Cheese", 1.50);
  oieStmt.run(2, 2, "Pepperoni", 2.00);

  // --- Reviews ---
  logger.info("Seeding reviews...");
  db.prepare(
    "INSERT INTO reviews (order_id, user_id, business_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
  ).run(1, 5, 1, 5, "Best pizza in town! The Margherita was perfect.");
  db.prepare(
    "INSERT INTO reviews (order_id, user_id, business_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
  ).run(3, 5, 1, 4, "Great pizza but could use a bit more sauce.");
  db.prepare(
    "INSERT INTO reviews (order_id, user_id, business_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
  ).run(4, 7, 2, 5, "Incredible sushi! The Dragon Roll was amazing.");
  db.prepare(
    "INSERT INTO reviews (order_id, user_id, business_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
  ).run(6, 9, 3, 4, "Burger was juicy and delicious. Fries were crispy.");
  db.prepare(
    "INSERT INTO reviews (order_id, user_id, business_id, rating, comment) VALUES (?, ?, ?, ?, ?)",
  ).run(7, 10, 3, 5, "Best burger joint in Austin! Will order again.");

  // --- Notifications ---
  logger.info("Seeding notifications...");
  db.prepare(
    `INSERT INTO notifications (user_id, business_id, title, body, type, order_id)
     VALUES (5, 1, 'Welcome to Pizza Paradise!', 'Thanks for your first order. Enjoy 10% off with WELCOME10!', 'promo', null)`,
  ).run();
  db.prepare(
    `INSERT INTO notifications (user_id, business_id, title, body, type, order_id)
     VALUES (5, 1, 'Order Delivered', 'Your order #1 has been delivered. Enjoy!', 'order_delivered', 1)`,
  ).run();
  db.prepare(
    `INSERT INTO notifications (user_id, business_id, title, body, type)
     VALUES (5, null, 'Loyalty Points Earned', 'You earned 27 points from your recent order!', 'loyalty')`,
  ).run();

  // --- Loyalty Transactions ---
  logger.info("Seeding loyalty transactions...");
  db.prepare(
    `INSERT INTO loyalty_transactions (user_id, business_id, points, type, order_id, description)
     VALUES (5, 1, 27, 'earn', 1, 'Earned 27 points from order #1')`,
  ).run();
  db.prepare(
    `INSERT INTO loyalty_transactions (user_id, business_id, points, type, order_id, description)
     VALUES (5, 1, 14, 'earn', 3, 'Earned 14 points from order #3')`,
  ).run();
  db.prepare(
    `INSERT INTO loyalty_transactions (user_id, business_id, points, type, order_id, description)
     VALUES (7, 2, 31, 'earn', 4, 'Earned 31 points from order #4')`,
  ).run();
  db.prepare(
    `INSERT INTO loyalty_transactions (user_id, business_id, points, type, order_id, description)
     VALUES (9, 3, 26, 'earn', 6, 'Earned 26 points from order #6')`,
  ).run();
  db.prepare(
    `INSERT INTO loyalty_transactions (user_id, business_id, points, type, order_id, description)
     VALUES (9, 3, 20, 'earn', 8, 'Earned 20 points from order #8')`,
  ).run();

  // --- Saved Addresses ---
  logger.info("Seeding addresses...");
  db.prepare(
    `INSERT INTO saved_addresses (user_id, label, address_line, city, postcode, lat, lng, is_default)
     VALUES (5, 'Home', '100 Park Ave', 'New York', '10001', 40.7128, -74.006, 1)`,
  ).run();
  db.prepare(
    `INSERT INTO saved_addresses (user_id, label, address_line, city, postcode, lat, lng, is_default)
     VALUES (5, 'Work', '350 Fifth Ave', 'New York', '10118', 40.7484, -73.9857, 0)`,
  ).run();
  db.prepare(
    `INSERT INTO saved_addresses (user_id, label, address_line, city, postcode, lat, lng, is_default)
     VALUES (7, 'Home', '300 Market St', 'San Francisco', '94102', 37.7749, -122.4194, 1)`,
  ).run();

  logger.info("Seed complete! Database populated with demo data.");
  logger.info("  - 3 businesses (Pizza Paradise, Sushi Master, Burger Joint)");
  logger.info("  - 10 users (1 superadmin, 3 merchants, 6 customers)");
  logger.info("  - 27 products with variants and extras");
  logger.info("  - 8 promo codes");
  logger.info("  - 8 sample orders with items");
  logger.info("  - 5 reviews, notifications, loyalty transactions");
  logger.info("");
  logger.info("Login credentials:");
  logger.info("  Superadmin: admin@platform.com / password123");
  logger.info("  Pizza: owner@pizzaparadise.com / password123");
  logger.info("  Sushi: owner@sushimaster.com / password123");
  logger.info("  Burger: owner@burgerjoint.com / password123");
  logger.info("  Customer: alice@example.com / password123");

  closeDb();
}

seed();
