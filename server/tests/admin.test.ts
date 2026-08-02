import { describe, it, expect } from "vitest";
import { request, loginAs } from "./helpers.js";

describe("Admin API", () => {
  describe("GET /api/admin/dashboard", () => {
    it("returns snake_case dashboard stats for superadmin", async () => {
      const { token } = await loginAs("admin@burgerrepublic.com");

      const res = await request
        .get("/api/admin/dashboard")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      const data = res.body.data;
      // Snake-case keys
      expect(data).toHaveProperty("total_orders");
      expect(data).toHaveProperty("total_revenue");
      expect(data).toHaveProperty("active_users");
      expect(data).toHaveProperty("orders_today");
      expect(data).toHaveProperty("users_today");
      expect(data).toHaveProperty("revenue_today");

      // Business fields
      expect(data).toHaveProperty("total_businesses");
      expect(data.total_businesses).toBe(1);
      expect(data).toHaveProperty("recent_businesses");
      expect(Array.isArray(data.recent_businesses)).toBe(true);
      expect(data.recent_businesses.length).toBeGreaterThanOrEqual(1);

      const biz = data.recent_businesses[0];
      expect(biz).toHaveProperty("id");
      expect(biz).toHaveProperty("name");
      expect(biz).toHaveProperty("slug");
      expect(biz).toHaveProperty("is_active");
      expect(biz).toHaveProperty("created_at");
    });

    it("returns 403 for merchant user", async () => {
      const { token } = await loginAs("owner@burgerrepublic.com");

      await request
        .get("/api/admin/dashboard")
        .set("Authorization", `Bearer ${token}`)
        .expect(403);
    });
  });

  describe("GET /api/admin/businesses", () => {
    it("returns array of businesses for superadmin", async () => {
      const { token } = await loginAs("admin@burgerrepublic.com");

      const res = await request
        .get("/api/admin/businesses")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      const data = res.body.data;
      expect(Array.isArray(data)).toBe(true);
      expect(data.length).toBeGreaterThanOrEqual(1);

      const biz = data[0];
      expect(biz).toHaveProperty("id");
      expect(biz).toHaveProperty("name");
      expect(biz).toHaveProperty("slug");
      expect(biz).toHaveProperty("is_active");
      expect(biz).toHaveProperty("created_at");
    });

    it("returns 403 for merchant user", async () => {
      const { token } = await loginAs("owner@burgerrepublic.com");

      await request
        .get("/api/admin/businesses")
        .set("Authorization", `Bearer ${token}`)
        .expect(403);
    });
  });

  describe("PUT /api/admin/businesses/:id/suspend", () => {
    it("suspends a business (is_active: false)", async () => {
      const { token } = await loginAs("admin@burgerrepublic.com");

      const res = await request
        .put("/api/admin/businesses/1/suspend")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(res.body.data.is_active).toBe(false);
    });
  });

  describe("PUT /api/admin/businesses/:id/reactivate", () => {
    it("reactivates a business (is_active: true)", async () => {
      const { token } = await loginAs("admin@burgerrepublic.com");

      // Suspend first to ensure we're testing reactivation
      await request
        .put("/api/admin/businesses/1/suspend")
        .set("Authorization", `Bearer ${token}`);

      const res = await request
        .put("/api/admin/businesses/1/reactivate")
        .set("Authorization", `Bearer ${token}`)
        .expect(200);

      expect(res.body.data.is_active).toBe(true);
    });
  });
});
