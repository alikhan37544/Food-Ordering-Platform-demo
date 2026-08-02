import { test, expect } from "@playwright/test";

const DEMO_PASSWORD = "password123";

/**
 * Authentication E2E tests.
 *
 * Selectors are derived from the actual UI components:
 * - LoginPage uses <Input> without name attributes → target by type
 * - Error messages render inline via [class*="--color-error"] divs
 * - Navbar has a <nav> element with "Menu" link, profile dropdown
 * - Logout: click avatar button in nav → then button "Logout"
 * - Toast component has no data-testid or role="alert" (verified in Toast.tsx)
 * - Register after success redirects to "/" via window.location.href
 * - AuthContext logout() clears localStorage and redirects to /login
 * - /orders is protected (wrapped in <ProtectedRoute>)
 */

test.describe("Authentication", () => {
  test("@smoke customer login succeeds", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "alice@example.com");
    await page.fill('input[type="password"]', DEMO_PASSWORD);
    await page.getByRole("button", { name: /Sign In/ }).click();

    // Customer login redirects to home (/)
    await page.waitForURL("**/", { timeout: 10_000 });
    await expect(page).toHaveURL("/");
    // Verify page content loaded (not blank/error)
    await expect(page.locator("body")).toBeVisible();
  });

  test("@smoke merchant login succeeds", async ({ page }) => {
    await page.goto("/merchant/login");
    await page.fill('input[type="email"]', "owner@burgerrepublic.com");
    await page.fill('input[type="password"]', DEMO_PASSWORD);
    await page.getByRole("button", { name: /Sign In to Owner Portal/ }).click();

    await page.waitForURL("**/merchant/dashboard", { timeout: 10_000 });
    await expect(page).toHaveURL(/merchant\/dashboard/);
  });

  test("@smoke admin login succeeds", async ({ page }) => {
    await page.goto("/admin/login");
    await page.fill('input[type="email"]', "admin@burgerrepublic.com");
    await page.fill('input[type="password"]', DEMO_PASSWORD);
    await page.getByRole("button", { name: /Sign In to Admin Panel/ }).click();

    await page.waitForURL("**/admin/dashboard", { timeout: 10_000 });
    await expect(page).toHaveURL(/admin\/dashboard/);
  });

  test("register new account and auto-login", async ({ page }) => {
    const email = `test-${Date.now()}@example.com`;
    await page.goto("/register");

    // RegisterPage inputs: no name attributes; target by placeholder
    await page.fill('input[placeholder="John Doe"]', "Test User");
    await page.fill('input[placeholder="you@example.com"]', email);
    await page.fill('input[placeholder="At least 6 characters"]', DEMO_PASSWORD);
    await page.fill('input[placeholder="Repeat your password"]', DEMO_PASSWORD);
    await page.getByRole("button", { name: /Create Account/ }).click();

    // Registration auto-logs in and redirects to home via window.location.href
    await page.waitForURL("**/", { timeout: 10_000 });
    await expect(page.locator("nav")).toContainText("Menu");
    await expect(page).toHaveURL("/");
  });

  test("@smoke invalid login shows error", async ({ page }) => {
    await page.goto("/login");
    await page.fill('input[type="email"]', "alice@example.com");
    await page.fill('input[type="password"]', "WRONG_PASSWORD");
    await page.getByRole("button", { name: /Sign In/ }).click();

    // Error indicator: the red error div uses CSS var(--color-error)
    // After bad login, the page remains on /login and an inline error appears
    await expect(page).toHaveURL(/login/);
    const errorIndicator = page.locator('[class*="color-error"]').first();
    await expect(errorIndicator).toBeVisible({ timeout: 5_000 });
  });

  test("logout redirects to login and protects routes", async ({ page }) => {
    // Login as customer
    await page.goto("/login");
    await page.fill('input[type="email"]', "alice@example.com");
    await page.fill('input[type="password"]', DEMO_PASSWORD);
    await page.getByRole("button", { name: /Sign In/ }).click();
    await page.waitForURL("**/", { timeout: 10_000 });

    // Open profile dropdown: click the avatar button in nav
    // The avatar button contains a span with bg-[var(--color-primary)] (the initial circle)
    await page
      .locator("nav button")
      .filter({ has: page.locator('[class*="--color-primary"]') })
      .first()
      .click();
    // Click Logout in the dropdown
    await page.getByRole("button", { name: "Logout" }).click();

    // Customer logout redirects to /login (per AuthContext.logout)
    await page.waitForURL("**/login", { timeout: 10_000 });

    // Try accessing a protected route (/orders is wrapped in <ProtectedRoute>)
    await page.goto("/orders");
    await expect(page).toHaveURL(/login/);
  });
});
