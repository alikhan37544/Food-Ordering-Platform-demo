import postgres from "postgres";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const TEST_DB_URL =
  "postgres://postgres:postgres@localhost:5432/burger_republic_test";

export async function setup(): Promise<void> {
  // Set env before any module loads
  process.env["DATABASE_URL"] = TEST_DB_URL;

  const sql = postgres(TEST_DB_URL, {
    max: 5,
    prepare: false,
    onnotice: () => {},
  });

  // Apply schema
  const schemaPath = join(__dirname, "..", "src", "db", "schema.sql");
  const schema = readFileSync(schemaPath, "utf-8");
  await sql.unsafe(schema);
  await sql.end();

  // Seed via separate process to avoid env/singleton conflicts
  execSync("npx tsx src/db/seed.ts", {
    cwd: join(__dirname, ".."),
    env: { ...process.env, DATABASE_URL: TEST_DB_URL },
    stdio: "inherit",
  });
}

export async function teardown(): Promise<void> {
  // no-op
}
