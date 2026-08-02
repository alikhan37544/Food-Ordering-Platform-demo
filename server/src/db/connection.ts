import postgres from "postgres";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

let sql: ReturnType<typeof postgres> | null = null;

export function getDb(): ReturnType<typeof postgres> {
  if (!sql) {
    const databaseUrl =
      process.env["DATABASE_URL"] ??
      "postgres://postgres:postgres@localhost:5432/burger_republic";

    sql = postgres(databaseUrl, {
      max: 10,
      idle_timeout: 30,
      connect_timeout: 10,
      prepare: false,
      onnotice: () => {},
      types: {
        numeric: {
          from: [1700],
          parse: (value: string) => parseFloat(value),
        },
      },
    });
  }
  return sql;
}

export async function initDb(): Promise<void> {
  const db = getDb();
  const schemaPath = join(__dirname, "schema.sql");
  const schema = readFileSync(schemaPath, "utf-8");
  await db.unsafe(schema);
}

export function getSeedDb(url: string): ReturnType<typeof postgres> {
  return postgres(url, {
    max: 1,
    idle_timeout: 30,
    connect_timeout: 10,
    prepare: false,
    onnotice: () => {},
    types: {
      numeric: {
        from: [1700],
        parse: (value: string) => parseFloat(value),
      },
    },
  });
}

export async function healthCheck(): Promise<boolean> {
  try {
    const db = getDb();
    const [result] = await db`SELECT 1 AS alive`;
    return result !== undefined && (result as Record<string, unknown>)["alive"] === 1;
  } catch {
    return false;
  }
}

export async function closeDb(): Promise<void> {
  if (sql) {
    await sql.end();
    sql = null;
  }
}
