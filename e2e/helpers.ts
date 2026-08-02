import type { Page } from "@playwright/test";

export const DEMO_PASSWORD = "password123";

/** Generate a unique guest email for test isolation. */
export function uniqueEmail(): string {
  return `e2e-guest-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.com`;
}

/**
 * Poll `/api/health` until the API server is ready (local dev only).
 * Relies on Vite proxying /api → the Express server.
 */
export async function waitForApi(page: Page, timeout = 30_000): Promise<void> {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    try {
      const res = await page.request.get("/api/health");
      if (res.ok()) return;
    } catch {
      // Server not yet reachable
    }
    await page.waitForTimeout(500);
  }
  throw new Error("API health check did not respond within timeout");
}

/**
 * Login via the customer login page UI.
 * Navigates to /login, fills credentials, submits, and waits for redirect.
 */
export async function login(
  page: Page,
  email: string,
  password: string = DEMO_PASSWORD,
): Promise<void> {
  await page.goto("/login");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByPlaceholder("Your password").fill(password);
  await page.getByRole("button", { name: /sign in/i }).click();
  // Wait for navigation away from login (successful login redirects)
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 15_000 });
}
