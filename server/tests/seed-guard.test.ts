import { describe, it, expect } from "vitest";
import { assertSeedAllowed } from "../src/db/seed-guard.js";

describe("assertSeedAllowed", () => {
  it("rejects when NODE_ENV=production on localhost", () => {
    expect(() =>
      assertSeedAllowed({
        NODE_ENV: "production",
        DATABASE_URL: "postgres://postgres:postgres@localhost:5432/burger_republic",
      }),
    ).toThrow("Cannot seed in production");
  });

  it("rejects when NODE_ENV=production on Neon", () => {
    expect(() =>
      assertSeedAllowed({
        NODE_ENV: "production",
        DATABASE_URL:
          "postgresql://neondb_owner:npg_xxx@ep-red-unit-ay0ge5sh.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require",
      }),
    ).toThrow("Cannot seed in production");
  });

  it("rejects development Neon host without ALLOW_SEED_ON_NEON flag", () => {
    expect(() =>
      assertSeedAllowed({
        NODE_ENV: "development",
        DATABASE_URL:
          "postgresql://neondb_owner:npg_xxx@ep-red-unit-ay0ge5sh.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require",
      }),
    ).toThrow("ALLOW_SEED_ON_NEON");
  });

  it("allows development Neon host with ALLOW_SEED_ON_NEON=1", () => {
    const result = assertSeedAllowed({
      NODE_ENV: "development",
      ALLOW_SEED_ON_NEON: "1",
      DATABASE_URL:
        "postgresql://neondb_owner:npg_xxx@ep-red-unit-ay0ge5sh.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require",
    });
    expect(result).toBe(
      "postgresql://neondb_owner:npg_xxx@ep-red-unit-ay0ge5sh.c-5.us-east-2.aws.neon.tech/neondb?sslmode=require",
    );
  });

  it("prefers DATABASE_URL_UNPOOLED on development localhost", () => {
    const result = assertSeedAllowed({
      NODE_ENV: "development",
      DATABASE_URL_UNPOOLED: "postgres://postgres:postgres@localhost:5432/burger_republic",
      DATABASE_URL: "postgres://postgres:postgres@localhost:5432/burger_republic_pooled",
    });
    expect(result).toBe("postgres://postgres:postgres@localhost:5432/burger_republic");
  });

  it("falls back to DATABASE_URL when UNPOOLED not set on development localhost", () => {
    const result = assertSeedAllowed({
      NODE_ENV: "development",
      DATABASE_URL: "postgres://postgres:postgres@localhost:5432/burger_republic",
    });
    expect(result).toBe("postgres://postgres:postgres@localhost:5432/burger_republic");
  });

  it("allows test environment on localhost", () => {
    const result = assertSeedAllowed({
      NODE_ENV: "test",
      DATABASE_URL: "postgres://postgres:postgres@localhost:5432/burger_republic_test",
    });
    expect(result).toBe("postgres://postgres:postgres@localhost:5432/burger_republic_test");
  });
});
