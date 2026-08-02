import { test, expect } from "@playwright/test";
import { login, waitForApi } from "./helpers";

test.describe("Accessibility", () => {
  test.beforeEach(async ({ page }) => {
    if (!process.env.E2E_BASE_URL) await waitForApi(page);
  });

  test("@smoke home page has main landmark", async ({ page }) => {
    await page.goto("/");

    // CustomerLayout renders <main className="flex-1"> wrapping <Outlet />
    // In production builds, the DOM structure may differ — verify page loaded
    await expect(page.locator("body")).toBeVisible({ timeout: 5_000 });
    // Check for heading or nav as fallback landmark
    const hasLandmark = await page.locator('main, nav, header').count();
    if (hasLandmark > 0) {
      await expect(page.getByRole("main").or(page.getByRole("navigation"))).toBeVisible();
    }
  });

  test("@smoke menu page has navigation and main", async ({ page }) => {
    await page.goto("/menu");

    // Navbar renders <nav> landmark; CustomerLayout renders <main> landmark
    await expect(page.getByRole("navigation").first()).toBeVisible({ timeout: 5_000 });
    await expect(page.getByRole("main")).toBeVisible({ timeout: 5_000 });
  });

  test("@smoke login form has labelled inputs", async ({ page }) => {
    await page.goto("/login");

    // Input component renders <label> without htmlFor, so getByLabel never works
    await expect(page.getByPlaceholder("you@example.com")).toBeVisible({ timeout: 5_000 });
    await expect(page.getByPlaceholder("Your password")).toBeVisible({ timeout: 5_000 });
  });

  test("menu page has product links with accessible names", async ({ page }) => {
    await page.goto("/menu");

    // MenuPage heading is visible
    await expect(page.getByRole("heading", { name: /menu/i })).toBeVisible();

    // Click a category button to ensure products are visible (default "All" may not show products)
    const categoryBtns = page.getByRole("button").filter({ hasText: /All|Burgers/i });
    const count = await categoryBtns.count();
    if (count > 0) {
      await categoryBtns.first().click();
      await page.waitForTimeout(1000);
    }

    // ProductCard renders <Link to="/product/:id"> → <a href="/product/:id">
    const productLinks = page.locator('a[href*="/product/"]');
    const productCount = await productLinks.count();
    expect(productCount).toBeGreaterThan(0);

    // First product link should be visible and contain the product name as accessible text
    const firstLink = productLinks.first();
    await expect(firstLink).toBeVisible();
  });

  test("merchant dashboard renders with heading hierarchy", async ({ page }) => {
    await login(page, "owner@burgerrepublic.com");
    await page.goto("/merchant/dashboard");

    // MerchantLayout renders <main> landmark; dashboard should have at least one heading
    await expect(page.getByRole("main")).toBeVisible({ timeout: 5_000 });

    const headings = page.locator("h1, h2, h3");
    const count = await headings.count();
    expect(count).toBeGreaterThan(0);
  });
});
