import { execSync } from "node:child_process";
import postgres from "postgres";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

async function globalSetup(): Promise<void> {
  const e2eDb =
    process.env["E2E_DATABASE_URL"] ??
    "postgres://postgres:postgres@localhost:5432/burger_republic_e2e";

  // 1. Apply schema (CREATE TABLE IF NOT EXISTS) so seed has tables to work with
  const sql = postgres(e2eDb, { max: 1, prepare: false });
  const schemaPath = join(__dirname, "..", "server", "src", "db", "schema.sql");
  const schema = readFileSync(schemaPath, "utf-8");
  await sql.unsafe(schema);
  await sql.end();

  // 2. Run seed — clears all tables, inserts 6 users + 3 promos (WELCOME10, FREESHAKE, BURGER20) + 3 orders
  execSync("npm run seed -w server", {
    cwd: join(__dirname, ".."),
    env: {
      ...process.env,
      DATABASE_URL: e2eDb,
      DATABASE_URL_UNPOOLED: e2eDb,
      NODE_ENV: "test",
    },
    stdio: "inherit",
  });

  // 3. Insert EXPIRED10 promo (expired in 2024) — after seed since seed clears and re-inserts promos
  const sql2 = postgres(e2eDb, { max: 1, prepare: false });
  await sql2.unsafe(`
    INSERT INTO promo_codes (code, discount_type, discount_value, min_order_amount, is_first_order_only, expires_at)
    VALUES ('EXPIRED10', 'percentage', 10.00, 10.00, false, '2024-01-01T00:00:00Z')
    ON CONFLICT (code) DO NOTHING
  `);
  await sql2.end();
}

export default globalSetup;
