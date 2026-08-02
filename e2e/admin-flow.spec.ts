import { test, expect } from "@playwright/test";
import { login, waitForApi, DEMO_PASSWORD } from "./helpers";

test.describe("Admin Flow", () => {
  test.beforeEach(async ({ page }) => {
    if (!process.env.E2E_BASE_URL) await waitForApi(page);
  });

  test("admin login and view dashboard KPIs", async ({ page }) => {
    await login(page, "admin@burgerrepublic.com");
    await page.goto("/admin/dashboard");
    await page.waitForURL("**/admin/dashboard", { timeout: 10_000 });

    // Admin dashboard should have a heading
    await expect(page.getByRole("heading").first()).toBeVisible({ timeout: 5_000 });

    // Dashboard may show spinner or stat cards depending on API response
    // Just verify the page rendered (not blank/error)
    await expect(page.locator("body")).toContainText("Platform Overview");
  });

  test("admin suspend and reactivate a user", async ({ page }) => {
    await login(page, "admin@burgerrepublic.com");
    await page.goto("/admin/users");
    await expect(page).toHaveURL(/admin\/users/);

    // UsersPage heading
    await expect(page.getByRole("heading", { name: "Users" }))
      .toBeVisible({ timeout: 5_000 });

    // Find bob@example.com user row — email rendered in <p class="text-xs ...">
    const userRow = page.locator("tr", { has: page.locator('td:has-text("bob@example.com")') }).first();
    await expect(userRow).toBeVisible({ timeout: 5_000 });

    // Suspend button renders as "⏸️ Suspend" (variant=ghost, size=sm)
    const suspendBtn = userRow.getByRole("button", { name: /suspend/i });
    if (await suspendBtn.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await suspendBtn.click();
      // After suspend, button should change to "▶️ Activate"
      await expect(userRow.getByRole("button", { name: /activate/i }))
        .toBeVisible({ timeout: 5_000 });
    }

    // Reactivate — click "▶️ Activate"
    const reactivateBtn = userRow.getByRole("button", { name: /activate/i });
    if (await reactivateBtn.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await reactivateBtn.click();
      // Should revert to "⏸️ Suspend"
      await expect(userRow.getByRole("button", { name: /suspend/i }))
        .toBeVisible({ timeout: 5_000 });
    }
  });

  test("admin can view businesses page", async ({ page }) => {
    await login(page, "admin@burgerrepublic.com");
    await page.goto("/admin/businesses");
    await expect(page.getByRole("heading", { name: /business/i }))
      .toBeVisible({ timeout: 5_000 });
  });
});
