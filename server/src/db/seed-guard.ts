/**
 * Seed safety guard — prevents accidental production database wipes.
 *
 * Returns the resolved database URL that the seed operation should use.
 */
export function assertSeedAllowed(
  env: Record<string, string | undefined>,
): string {
  const url = env["DATABASE_URL_UNPOOLED"] ?? env["DATABASE_URL"] ?? "";

  if (env["NODE_ENV"] === "production") {
    throw new Error("Cannot seed in production");
  }

  const host = extractHost(url);
  if (host !== null && host.includes(".neon.tech") && env["ALLOW_SEED_ON_NEON"] !== "1") {
    throw new Error(
      "Seeding a Neon database requires ALLOW_SEED_ON_NEON=1 to be set. " +
        "Set this environment variable to confirm you want to seed the Neon database.",
    );
  }

  return url;
}

function extractHost(databaseUrl: string): string | null {
  try {
    const parsed = new URL(databaseUrl);
    return parsed.hostname;
  } catch {
    return null;
  }
}
