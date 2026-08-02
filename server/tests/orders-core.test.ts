import { describe, it, expect } from "vitest";
import { request, loginAs } from "./helpers.js";

describe("orders-core", () => {
  // ── Pagination ──────────────────────────────────────────────────

  describe("GET /api/products pagination", () => {
    it("returns paginated envelope when page=1&limit=2", async () => {
      // Given: seeded database with 10 products
      // When: requesting first page with limit 2
      const res = await request
        .get("/api/products?page=1&limit=2")
        .expect(200);

      // Then: paginated envelope with at most 2 items
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.data.length).toBeLessThanOrEqual(2);
      expect(res.body.total).toBeGreaterThanOrEqual(10);
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(2);
      expect(res.body.totalPages).toBeGreaterThanOrEqual(5);
    });

    it("returns second page with different products", async () => {
      // Given: seeded database with 10 products
      // When: requesting page 2 with limit 2
      const res = await request
        .get("/api/products?page=2&limit=2")
        .expect(200);

      // Then: paginated envelope with correct page number
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.data.length).toBeLessThanOrEqual(2);
      expect(res.body.page).toBe(2);
    });

    it("defaults when page/limit are omitted", async () => {
      // Given: no pagination params
      // When: plain request
      const res = await request.get("/api/products").expect(200);

      // Then: still returns paginated envelope with defaults
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.total).toBeGreaterThanOrEqual(10);
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(20);
    });
  });

  describe("GET /api/orders pagination", () => {
    it("returns paginated envelope for authenticated user", async () => {
      // Given: alice has at least 1 order
      const { token } = await loginAs("alice@example.com");

      // When: requesting orders with pagination
      const res = await request
        .get("/api/orders?page=1&limit=2")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      // Then: paginated envelope
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.data.length).toBeLessThanOrEqual(2);
      expect(res.body.total).toBeGreaterThanOrEqual(1);
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(2);
      expect(res.body.totalPages).toBeGreaterThanOrEqual(1);
    });

    it("defaults when page/limit are omitted", async () => {
      // Given: alice authenticated
      const { token } = await loginAs("alice@example.com");

      // When: plain request without pagination params
      const res = await request
        .get("/api/orders")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      // Then: paginated envelope with defaults
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.page).toBe(1);
      expect(res.body.limit).toBe(20);
    });
  });

  // ── Variant-less pricing (BUG 16) ──────────────────────────────

  describe("POST /api/orders with missing variantId", () => {
    it("falls back to cheapest available variant instead of pricing at £0", async () => {
      // Given: alice authenticated, product 1 has variants at £8.99 and £12.49
      const { token } = await loginAs("alice@example.com");

      // When: placing an order with productId but no variantId
      const res = await request
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`)
        .send({
          order_type: "delivery",
          items: [
            { productId: 1, quantity: 1 },
          ],
          delivery_address: JSON.stringify({
            label: "Home",
            address_line: "42 High Street",
            city: "Manchester",
            postcode: "M1 1AA",
          }),
        })
        .expect(201);

      // Then: unit_price should be > 0 (cheapest variant: £8.99)
      const items = res.body.data.items as readonly Record<string, unknown>[];
      expect(items.length).toBeGreaterThan(0);
      const unitPrice = Number(items[0]!.unit_price);
      expect(unitPrice).toBeGreaterThan(0);
      // Should be the cheapest variant price: 8.99
      expect(unitPrice).toBe(8.99);
      expect(items[0]!.variant_name).toBe("Single");
    });
  });

  // ── Reorder preserves extras (BUG 15) ──────────────────────────

  describe("POST /api/orders/:id/reorder preserves extras", () => {
    it("new order includes extras from the original order", async () => {
      // Given: alice places an order WITH extras (Extra Cheese on a burger)
      const { token } = await loginAs("alice@example.com");
      const createRes = await request
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`)
        .send({
          order_type: "collection",
          items: [
            {
              productId: 1,
              variantId: 1,
              quantity: 1,
              extras: [{ extraId: 2 }], // Extra Cheese
            },
          ],
        })
        .expect(201);
      const originalOrderId = createRes.body.data.id as number;
      const originalItems = createRes.body.data
        .items as readonly Record<string, unknown>[];
      // Verify original order has extras
      const originalExtras = originalItems[0]!.extras as readonly Record<
        string,
        unknown
      >[];
      expect(originalExtras.length).toBe(1);

      // When: reordering from that order
      const reorderRes = await request
        .post(`/api/orders/${originalOrderId}/reorder`)
        .set("Authorization", `Bearer ${token}`)
        .expect(201);

      // Then: the new order items include the same extras
      const newItems = reorderRes.body.data
        .items as readonly Record<string, unknown>[];
      expect(newItems.length).toBeGreaterThan(0);
      const newExtras = newItems[0]!.extras as readonly Record<
        string,
        unknown
      >[];
      expect(newExtras.length).toBe(1);
      // The extra should be Extra Cheese (name-based check since ids differ)
      expect(String(newExtras[0]!.name)).toBe("Extra Cheese");
    });
  });
});
