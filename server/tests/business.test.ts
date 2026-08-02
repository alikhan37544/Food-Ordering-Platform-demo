import { describe, it, expect } from "vitest";
import { request, loginAs } from "./helpers.js";

describe("business routes", () => {
  it("GET /api/business returns the business config with default primary_color", async () => {
    const res = await request.get("/api/business").expect(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.name).toBe("Burger Republic");
    expect(res.body.data.primary_color).toBe("#FF5722");
  });

  it("PUT /api/business as merchant updates business settings and persists changes", async () => {
    const { token } = await loginAs("owner@burgerrepublic.com");

    const newColor = "#00FF00";
    const res = await request
      .put("/api/business")
      .set("Authorization", `Bearer ${token}`)
      .send({ primary_color: newColor, delivery_fee: 4.99 })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.primary_color).toBe(newColor);
    expect(res.body.data.delivery_fee).toBe(4.99);

    // Verify persistence: GET should return the updated value
    const getRes = await request.get("/api/business").expect(200);
    expect(getRes.body.data.primary_color).toBe(newColor);

    // Restore default for other tests
    await request
      .put("/api/business")
      .set("Authorization", `Bearer ${token}`)
      .send({ primary_color: "#FF5722", delivery_fee: 3.50 })
      .expect(200);
  });

  it("PUT /api/business without auth returns 401", async () => {
    await request
      .put("/api/business")
      .send({ primary_color: "#FF0000" })
      .expect(401);
  });

  it("PUT /api/business as customer returns 403", async () => {
    const { token } = await loginAs("alice@example.com");

    await request
      .put("/api/business")
      .set("Authorization", `Bearer ${token}`)
      .send({ primary_color: "#FF0000" })
      .expect(403);
  });
});
