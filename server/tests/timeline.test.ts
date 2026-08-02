import { describe, it, expect } from "vitest";
import { request, loginAs } from "./helpers.js";

describe("order timeline", () => {
  // (a) POST /api/orders then GET /api/orders/track/:id returns timeline + timestamps
  describe("GET /api/orders/track/:id on a new order", () => {
    it("returns timeline array and timestamps object with pending entry", async () => {
      // Given: alice places an order
      const { token } = await loginAs("alice@example.com");
      const createRes = await request
        .post("/api/orders")
        .set("Authorization", `Bearer ${token}`)
        .send({
          order_type: "collection",
          items: [{ productId: 1, variantId: 1, quantity: 1 }],
        })
        .expect(201);
      const orderId = createRes.body.data.id as number;

      // When: fetching tracking for that order
      const trackRes = await request
        .get(`/api/orders/track/${orderId}`)
        .expect(200);

      // Then: response has timeline array
      const data = trackRes.body.data as Record<string, unknown>;
      expect(data).toHaveProperty("timeline");
      const timeline = data["timeline"] as readonly Record<string, unknown>[];
      expect(Array.isArray(timeline)).toBe(true);
      expect(timeline.length).toBeGreaterThan(0);

      // Then: pending step is completed:true (current status is pending)
      const pendingStep = timeline.find(
        (s) => s["status"] === "pending",
      );
      expect(pendingStep).toBeDefined();
      expect(pendingStep!["completed"]).toBe(true);

      // Then: response has timestamps object
      expect(data).toHaveProperty("timestamps");
      const timestamps = data["timestamps"] as Record<string, string>;
      expect(typeof timestamps).toBe("object");
      // Should have a 'pending' timestamp that is a valid ISO date string
      expect(timestamps).toHaveProperty("pending");
      expect(typeof timestamps["pending"]).toBe("string");
      const pendingDate = new Date(timestamps["pending"]!);
      expect(pendingDate.getTime()).not.toBeNaN();
    });
  });

  // (b) Drive through all statuses, verify timeline + timestamps at each step
  describe("full order lifecycle timeline", () => {
    it("shows correct completed flags and timestamps through all transitions including completed", async () => {
      // Given: alice places an order and merchant can update status
      const { token: customerToken } = await loginAs("alice@example.com");
      const { token: merchantToken } = await loginAs(
        "owner@burgerrepublic.com",
      );

      const createRes = await request
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          order_type: "collection",
          items: [{ productId: 1, variantId: 1, quantity: 1 }],
        })
        .expect(201);
      const orderId = createRes.body.data.id as number;

      // When: transitioning through all statuses
      const transitions = [
        "accepted",
        "preparing",
        "ready",
        "out_for_delivery",
        "delivered",
        "completed",
      ] as const;

      for (const status of transitions) {
        // PATCH to transition
        await request
          .patch(`/api/orders/${orderId}/status`)
          .set("Authorization", `Bearer ${merchantToken}`)
          .send({ status })
          .expect(200);

        // Then: GET track and verify
        const trackRes = await request
          .get(`/api/orders/track/${orderId}`)
          .expect(200);

        const data = trackRes.body.data as Record<string, unknown>;
        const timeline = data["timeline"] as readonly Record<
          string,
          unknown
        >[];
        const timestamps = data["timestamps"] as Record<string, string>;

        // timestamps should have an entry for the current status
        expect(timestamps).toHaveProperty(status);

        // Steps up to and including current status should be completed
        const statusFlow = [
          "pending",
          "accepted",
          "preparing",
          "ready",
          "out_for_delivery",
          "delivered",
          "completed",
        ];
        const currentIdx = statusFlow.indexOf(status);
        for (let i = 0; i <= currentIdx; i++) {
          const step = timeline.find((s) => s["status"] === statusFlow[i]);
          expect(step, `step ${statusFlow[i]} should exist at status ${status}`).toBeDefined();
          expect(
            step!["completed"],
            `step ${statusFlow[i]} should be completed at status ${status}`,
          ).toBe(true);
        }
      }

      // After all transitions (completed): ALL steps should be completed:true
      const finalTrackRes = await request
        .get(`/api/orders/track/${orderId}`)
        .expect(200);
      const finalData = finalTrackRes.body.data as Record<string, unknown>;
      const finalTimeline = finalData["timeline"] as readonly Record<
        string,
        unknown
      >[];

      for (const step of finalTimeline) {
        expect(
          step["completed"],
          `step ${String(step["status"])} should be completed for completed order`,
        ).toBe(true);
      }
    });
  });

  // (c) Cancel mid-flow — verify partial timeline
  describe("cancelled order timeline", () => {
    it("shows correct partial timeline when cancelled mid-flow", async () => {
      // Given: order placed and advanced to 'preparing'
      const { token: customerToken } = await loginAs("alice@example.com");
      const { token: merchantToken } = await loginAs(
        "owner@burgerrepublic.com",
      );

      const createRes = await request
        .post("/api/orders")
        .set("Authorization", `Bearer ${customerToken}`)
        .send({
          order_type: "collection",
          items: [{ productId: 1, variantId: 1, quantity: 1 }],
        })
        .expect(201);
      const orderId = createRes.body.data.id as number;

      // Advance: pending → accepted → preparing
      await request
        .patch(`/api/orders/${orderId}/status`)
        .set("Authorization", `Bearer ${merchantToken}`)
        .send({ status: "accepted" })
        .expect(200);
      await request
        .patch(`/api/orders/${orderId}/status`)
        .set("Authorization", `Bearer ${merchantToken}`)
        .send({ status: "preparing" })
        .expect(200);

      // When: cancelling from preparing
      await request
        .patch(`/api/orders/${orderId}/status`)
        .set("Authorization", `Bearer ${merchantToken}`)
        .send({ status: "cancelled" })
        .expect(200);

      // Then: GET track shows partial timeline
      const trackRes = await request
        .get(`/api/orders/track/${orderId}`)
        .expect(200);

      const data = trackRes.body.data as Record<string, unknown>;
      const timeline = data["timeline"] as readonly Record<
        string,
        unknown
      >[];
      const timestamps = data["timestamps"] as Record<string, string>;

      // Status is cancelled
      expect(data["status"]).toBe("cancelled");

      // Timestamps should have entries for pending, accepted, preparing
      expect(timestamps).toHaveProperty("pending");
      expect(timestamps).toHaveProperty("accepted");
      expect(timestamps).toHaveProperty("preparing");

      // Timeline: pending, accepted, preparing completed; rest not
      const completedStatuses = ["pending", "accepted", "preparing"];
      const notCompletedStatuses = [
        "ready",
        "out_for_delivery",
        "delivered",
        "completed",
      ];

      for (const status of completedStatuses) {
        const step = timeline.find((s) => s["status"] === status);
        expect(step).toBeDefined();
        expect(step!["completed"]).toBe(true);
      }

      for (const status of notCompletedStatuses) {
        const step = timeline.find((s) => s["status"] === status);
        expect(step).toBeDefined();
        expect(step!["completed"]).toBe(false);
      }
    });
  });
});
