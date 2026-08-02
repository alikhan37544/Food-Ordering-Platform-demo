import { describe, it, expect } from "vitest";
import { request } from "./helpers.js";

describe("Auth Security", () => {
  it("should force customer role on self-registration even if superadmin is requested", async () => {
    // Given: a registration request that attempts privilege escalation
    const email = `test-${Date.now()}@example.com`;

    // When: registering with role=superadmin
    const res = await request.post("/api/auth/register").send({
      email,
      password: "password123",
      name: "Hacker",
      phone: "+447000000000",
      role: "superadmin",
    });

    // Then: user is created as customer, not superadmin
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe("customer");

    // And: the customer token cannot access admin endpoints
    const token = res.body.data.token as string;
    const adminRes = await request
      .get("/api/admin/dashboard")
      .set("Authorization", `Bearer ${token}`);
    expect(adminRes.status).toBe(403);
  });
});
