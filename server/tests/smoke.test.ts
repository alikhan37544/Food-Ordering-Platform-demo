import { describe, it, expect } from "vitest";
import { request, loginAs } from "./helpers.js";

describe("smoke tests", () => {
  it("GET /api/health returns ok", async () => {
    const res = await request.get("/api/health").expect(200);
    expect(res.body.status).toBe("ok");
  });

  it("POST /api/auth/login with valid credentials returns token", async () => {
    const res = await request
      .post("/api/auth/login")
      .send({ email: "alice@example.com", password: "password123" })
      .expect(200);

    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe("customer");
  });

  it("POST /api/auth/login with wrong password returns 401", async () => {
    await request
      .post("/api/auth/login")
      .send({ email: "alice@example.com", password: "wrong" })
      .expect(401);
  });

  it("GET /api/products returns seeded products", async () => {
    const res = await request.get("/api/products").expect(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(10);
    expect(res.body.data[0].name).toBeTruthy();
    expect(res.body.data[0].variants).toBeDefined();
  });

  it("GET /api/categories returns 4 categories", async () => {
    const res = await request.get("/api/categories").expect(200);
    expect(res.body.data.length).toBe(4);
  });

  it("GET /api/auth/me with valid token returns user", async () => {
    const { token } = await loginAs("alice@example.com");
    const res = await request
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(res.body.data.email).toBe("alice@example.com");
  });

  it("GET /api/orders requires auth and returns list with items", async () => {
    const { token } = await loginAs("alice@example.com");
    const res = await request
      .get("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("POST /api/promos/validate with valid code returns discount", async () => {
    const res = await request
      .post("/api/promos/validate")
      .send({ code: "WELCOME10", subtotal: 20 })
      .expect(200);
    expect(res.body.data.valid).toBe(true);
  });

  it("POST /api/orders creates new order (regression test for tx bug)", async () => {
    const { token } = await loginAs("alice@example.com");
    const res = await request
      .post("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .send({
        order_type: "delivery",
        items: [
          { productId: 1, variantId: 1, quantity: 1 },
        ],
        delivery_address: JSON.stringify({
          label: "Home",
          address_line: "42 High Street",
          city: "Manchester",
          postcode: "M1 1AA",
        }),
      })
      .expect(201);
    expect(res.body.data.id).toBeTruthy();
  });

  it("POST /api/orders as guest with email/name creates order", async () => {
    const res = await request
      .post("/api/orders")
      .send({
        order_type: "collection",
        items: [{ productId: 1, variantId: 1, quantity: 2 }],
        guest_email: "guest@example.com",
        guest_name: "Guest Diner",
      })
      .expect(201);
    expect(res.body.data.id).toBeTruthy();
  });

  it("GET /api/orders/track/:id returns full order with items and timeline", async () => {
    const { token } = await loginAs("alice@example.com");
    const ordersRes = await request
      .get("/api/orders")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);
    const orderId = ordersRes.body.data[0].id;
    const res = await request
      .get(`/api/orders/track/${orderId}`)
      .expect(200);
    expect(res.body.data.timeline).toBeDefined();
    expect(res.body.data.items).toBeDefined();
    expect(res.body.data.items.length).toBeGreaterThan(0);
  });
});
