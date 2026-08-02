import { defineConfig, devices } from "@playwright/test";

const external = !!process.env.E2E_BASE_URL;
const e2eDb = process.env.E2E_DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/burger_republic_e2e";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: external
    ? undefined
    : [
        {
          command: "npm run dev",
          port: 5173,
          timeout: 120_000,
          reuseExistingServer: false,
          env: {
            ...process.env,
            DATABASE_URL: e2eDb,
            DATABASE_URL_UNPOOLED: e2eDb,
            NODE_ENV: "test",
          },
        },
      ],
  globalSetup: external ? undefined : "./e2e/global-setup.ts",
});
