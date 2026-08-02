import { test, expect } from "@playwright/test";
import { login, uniqueEmail, waitForApi } from "./helpers";

test.describe("Customer Flow", () => {
  test.beforeEach(async ({ page }) => {
    if (!process.env.E2E_BASE_URL) await waitForApi(page);
  });

  // ── @smoke: Read-only navigation ──────────────────────────────

  test("@smoke browse menu page", async ({ page }) => {
    await page.goto("/menu");

    // Page heading
    await expect(page.getByRole("heading", { name: /menu/i })).toBeVisible();

    // Product cards render as links to /product/:id with an <h4> for the name
    await expect(
      page.locator('a[href*="/product/"] h4').first(),
    ).toBeVisible({ timeout: 5_000 });
  });

  test("@smoke view product detail", async ({ page }) => {
    await page.goto("/menu");

    // Click the first product card link
    await page.locator('a[href*="/product/"]').first().click();

    // Should be on a product detail page
    await expect(page).toHaveURL(/\/product\//);

    // Product heading (h1 with the product name) is visible
    await expect(page.getByRole("heading").first()).toBeVisible();

    // Price and "Add to Cart" button are present
    await expect(
      page.getByText(/^£\d+(\.\d{2})?$/).first(),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /add to cart/i }),
    ).toBeVisible();
  });

  test("@smoke view order tracking for seeded order", async ({ page }) => {
    // Order 3 is seeded as pending, collection type
    await page.goto("/order/3");

    // OrderTimeline renders with "Order Placed" as the first status step
    await expect(page.getByText("Order Placed")).toBeVisible({
      timeout: 5_000,
    });

    // Status badge shows the current status
    await expect(page.getByText(/pending/i).first()).toBeVisible();
  });

  // ── Cart interactions ─────────────────────────────────────────

  test("add product to cart via menu", async ({ page }) => {
    await page.goto("/menu");

    // Click first product to go to detail page
    await page.locator('a[href*="/product/"]').first().click();
    await page.waitForURL(/\/product\//);

    // Add to cart from product detail
    await page.getByRole("button", { name: /add to cart/i }).click();

    // Navigate to cart page
    await page.goto("/cart");

    // Cart should have at least one item — product name is in an <h4>
    await expect(
      page.locator("h4").first(),
    ).toBeVisible({ timeout: 5_000 });

    // "Your Cart" heading is visible
    await expect(
      page.getByRole("heading", { name: /your cart/i }),
    ).toBeVisible();
  });

  test("apply promo code in cart", async ({ page }) => {
    // Add a product first via the quick "+ Add" button on a product card
    await page.goto("/menu");
    await page.getByRole("button", { name: "+ Add" }).first().click();

    await page.goto("/cart");

    // Enter promo code
    await page.getByPlaceholder("Enter promo code").fill("WELCOME10");
    await page.getByRole("button", { name: "Apply" }).click();

    // After successful validation, the applied-promo indicator shows a
    // "Remove" button next to the promo code label
    await expect(
      page.getByRole("button", { name: "Remove" }),
    ).toBeVisible({ timeout: 5_000 });
  });

  // ── Checkout flows ────────────────────────────────────────────

  test("guest checkout with collection", async ({ page }) => {
    // Add product from menu via quick-add
    await page.goto("/menu");
    await page.getByRole("button", { name: "+ Add" }).first().click();

    // Go directly to checkout (cart is in React context)
    await page.goto("/checkout");

    // Fill guest details (name and email labels exist but lack htmlFor;
    // use placeholder selectors).
    await page.getByPlaceholder("Your name").fill("E2E Guest");
    await page.getByPlaceholder("your@email.com").fill(uniqueEmail());

    // Select collection — order type buttons have emoji prefixes
    await page.getByRole("button", { name: /collection/i }).click();

    // Collection address card only renders when business?.address is set; verify order can be placed
    await expect(page.getByRole("button", { name: /place order/i })).toBeEnabled();

    // Place order
    await page.getByRole("button", { name: /place order/i }).click();

    // Should redirect to order tracking page
    await page.waitForURL(/\/order\//, { timeout: 15_000 });
    await expect(page).toHaveURL(/\/order\//);

    // Order tracking page shows timeline
    await expect(page.getByText("Order Placed", { exact: true })).toBeVisible({
      timeout: 5_000,
    });
  });

  test("logged-in customer checkout with delivery", async ({ page }) => {
    await login(page, "bob@example.com");

    // Add product from menu
    await page.goto("/menu");
    await page.getByRole("button", { name: "+ Add" }).first().click();

    await page.goto("/checkout");

    // Delivery is the default order type; click to be safe
    await page.getByRole("button", { name: /delivery/i }).click();

    // Fill delivery address (Bob has a saved address but checkout does
    // not auto-fill; we supply values explicitly).
    await page.getByPlaceholder("Street address").fill("10 Downing Street");
    await page.getByPlaceholder("City").fill("London");
    await page.getByPlaceholder("Postcode").fill("SW1A 2AA");

    // Place order
    await page.getByRole("button", { name: /place order/i }).click();

    // Should redirect to order tracking
    await page.waitForURL(/\/order\//, { timeout: 15_000 });
    await expect(page).toHaveURL(/\/order\//);

    // Timeline is visible
    await expect(page.getByText("Order Placed", { exact: true })).toBeVisible({
      timeout: 5_000,
    });
  });

  // ── Order history ─────────────────────────────────────────────

  test("order history shows orders", async ({ page }) => {
    await login(page, "alice@example.com");
    await page.goto("/orders");

    // Page heading
    await expect(
      page.getByRole("heading", { name: /order history/i }),
    ).toBeVisible({ timeout: 5_000 });

    // Alice has 1 seeded order — at least one Order # link is visible
    await expect(
      page.getByText(/order #\d+/i).first(),
    ).toBeVisible({ timeout: 5_000 });
  });
});
