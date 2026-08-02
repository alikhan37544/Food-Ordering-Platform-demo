import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globals: true,
    globalSetup: ["./tests/global-setup.ts"],
    pool: "forks",
    poolOptions: {
      forks: {
        singleFork: true,
      },
    },
    env: {
      DATABASE_URL:
        "postgres://postgres:postgres@localhost:5432/burger_republic_test",
      JWT_SECRET: "test-jwt-secret",
      JWT_REFRESH_SECRET: "test-refresh-secret",
      STRIPE_SECRET_KEY: "sk_test_demo",
      STRIPE_WEBHOOK_SECRET: "whsec_demo",
      CLIENT_URL: "http://localhost:5173",
      NODE_ENV: "test",
      PORT: "0",
    },
    testTimeout: 15000,
  },
});
