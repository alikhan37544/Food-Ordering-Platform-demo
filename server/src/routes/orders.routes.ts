import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { enforceBusinessScope } from "../middleware/business-scope.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as orderService from "../services/order.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router({ mergeParams: true });

function asyncHandler(
  fn: (req: Request, res: Response) => void,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      fn(req, res);
    } catch (err) {
      next(err);
    }
  };
}

const orderItemSchema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().optional(),
  quantity: z.number().int().positive().default(1),
  extras: z
    .array(
      z.object({
        extraId: z.number().int().positive(),
      }),
    )
    .optional(),
  specialInstructions: z.string().optional(),
});

const placeOrderSchema = z.object({
  order_type: z.enum(["delivery", "collection"]),
  scheduled_time: z.string().optional(),
  items: z.array(orderItemSchema).min(1),
  delivery_address: z.string().optional(),
  notes: z.string().optional(),
  promo_code: z.string().optional(),
  guest_email: z.string().email().optional(),
  guest_name: z.string().optional(),
});

const statusUpdateSchema = z.object({
  status: z.enum([
    "pending",
    "accepted",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
    "completed",
    "cancelled",
    "refunded",
  ]),
});

const orderQuerySchema = z.object({
  status: z.string().optional(),
});

function getBusinessId(req: Request): number {
  const bId = req.params["businessId"];
  if (bId === undefined) throw new Error("businessId param required");
  return parseInt(bId, 10);
}

// Place order (businessId from parent router via mergeParams)
router.post(
  "/",
  authenticate,
  validate(placeOrderSchema),
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const businessId = getBusinessId(req);
    const body = req.body as Record<string, unknown>;

    const order = orderService.placeOrder({
      business_id: businessId,
      user_id: req.user.userId,
      order_type: body["order_type"] as orderService.OrderType,
      items: body["items"] as readonly orderService.PlaceOrderItem[],
      scheduled_time: body["scheduled_time"] as string | undefined,
      delivery_address: body["delivery_address"] as string | undefined,
      notes: body["notes"] as string | undefined,
      promo_code: body["promo_code"] as string | undefined,
      guest_email: body["guest_email"] as string | undefined,
      guest_name: body["guest_name"] as string | undefined,
    });

    auditLog(req, {
      action: "order.place",
      entityType: "order",
      entityId: (order as Record<string, unknown>)["id"] as number,
    });

    res.status(201).json({ success: true, data: order });
  }),
);

// List orders (businessId from parent router via mergeParams)
router.get(
  "/",
  authenticate,
  validate(orderQuerySchema, "query"),
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const businessId = getBusinessId(req);
    const status = (req.query as Record<string, string>)["status"];

    let userId: number | undefined;
    if (req.user.role === "customer") {
      userId = req.user.userId;
    } else if (req.user.role === "merchant") {
      if (req.user.businessId !== businessId) {
        res.status(403).json({
          success: false,
          error: "FORBIDDEN",
        });
        return;
      }
    }

    const orders = orderService.listOrders({
      businessId,
      status,
      userId,
    });
    res.json({ success: true, data: orders });
  }),
);

// Get order detail
router.get(
  "/:id",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const orderId = parseInt(req.params["id"] ?? "0", 10);
    const businessId = getBusinessId(req);

    const order = orderService.getOrder(orderId) as Record<string, unknown>;

    // Customer can only see own orders
    if (
      req.user.role === "customer" &&
      order["user_id"] !== req.user.userId
    ) {
      res.status(403).json({
        success: false,
        error: "FORBIDDEN",
      });
      return;
    }

    // Merchant can only see own business orders
    if (
      req.user.role === "merchant" &&
      order["business_id"] !== req.user.businessId
    ) {
      res.status(403).json({
        success: false,
        error: "FORBIDDEN",
      });
      return;
    }

    // Attach business name
    res.json({ success: true, data: order });
  }),
);

// Update order status
router.patch(
  "/:id/status",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(statusUpdateSchema),
  asyncHandler((req, res) => {
    const orderId = parseInt(req.params["id"] ?? "0", 10);
    const body = req.body as { status: orderService.OrderStatus };
    const order = orderService.updateOrderStatus(orderId, body.status);

    auditLog(req, {
      action: "order.status_change",
      entityType: "order",
      entityId: orderId,
      details: JSON.stringify({ newStatus: body.status }),
    });

    res.json({ success: true, data: order });
  }),
);

// Public order tracking
router.get(
  "/orders/track/:id",
  asyncHandler((req, res) => {
    const orderId = parseInt(req.params["id"] ?? "0", 10);
    const tracking = orderService.getOrderTracking(orderId);
    res.json({ success: true, data: tracking });
  }),
);

// Reorder
router.post(
  "/orders/:id/reorder",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const orderId = parseInt(req.params["id"] ?? "0", 10);
    const newOrder = orderService.reorderItems(req.user.userId, orderId);
    res.status(201).json({ success: true, data: newOrder });
  }),
);

export { router as orderRoutes };
// Re-export type for usage in route
export type { OrderStatus } from "@food-ordering/shared";
