import { test, expect } from "@playwright/test";
import { login, waitForApi } from "./helpers";

test.describe("Error States", () => {
  test.beforeEach(async ({ page }) => {
    if (!process.env.E2E_BASE_URL) await waitForApi(page);
  });

  test("@smoke 404 page for unknown route", async ({ page }) => {
    await page.goto("/this-route-does-not-exist-12345");

    // NotFoundPage renders <h1>404</h1> and "Page Not Found — ..."
    await expect(page.getByRole("heading", { name: "404" }))
      .toBeVisible({ timeout: 5_000 });
    await expect(page.getByText(/page not found/i))
      .toBeVisible({ timeout: 5_000 });
  });

  test("@smoke invalid promo code shows error", async ({ page }) => {
    // Navigate to menu and click first product card
    await page.goto("/menu");

    // ProductCard renders <a href="/product/:id"> via react-router Link
    const firstProductLink = page.locator('a[href*="/product/"]').first();
    await expect(firstProductLink).toBeVisible({ timeout: 5_000 });
    await firstProductLink.click();

    await page.waitForURL(/\/product\//);
    // ProductPage has "Add to Cart" button
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await page.goto("/cart");

    // CartPage promo input has placeholder="Enter promo code"
    const promoInput = page.getByPlaceholder("Enter promo code");
    await promoInput.fill("INVALIDCODE12345");

    // Apply button
    await page.getByRole("button", { name: "Apply" }).click();

    // Toast should appear with error message
    // CartPage uses showToast({ type: 'error', message: ... }) which renders in a Toast container
    await expect(page.getByText(/invalid|not found|error/i).first())
      .toBeVisible({ timeout: 5_000 });
  });

  test("@smoke expired promo shows expired error", async ({ page }) => {
    // Navigate to menu and click first product card
    await page.goto("/menu");

    const firstProductLink = page.locator('a[href*="/product/"]').first();
    await expect(firstProductLink).toBeVisible({ timeout: 5_000 });
    await firstProductLink.click();

    await page.waitForURL(/\/product\//);
    await page.getByRole("button", { name: "Add to Cart" }).click();
    await page.goto("/cart");

    // Enter EXPIRED10 (seeded with expires_at='2024-01-01' via global-setup)
    const promoInput = page.getByPlaceholder("Enter promo code");
    await promoInput.fill("EXPIRED10");

    await page.getByRole("button", { name: "Apply" }).click();

    // Should show an error message (API returns error for expired via promosApi.validate)
    await expect(page.getByText(/expired|invalid|error/i).first())
      .toBeVisible({ timeout: 5_000 });
  });

  test("protected route redirects to login when unauthenticated", async ({ page }) => {
    // /orders is protected by <ProtectedRoute> which redirects to /login?return=%2Forders
    await page.goto("/orders");

    await page.waitForURL("**/login*", { timeout: 10_000 });
    await expect(page).toHaveURL(/login/);
  });
});
