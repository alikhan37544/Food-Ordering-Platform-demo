import { Router } from "express";
import { z } from "zod";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as orderService from "../services/order.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

function asyncHandler(
  fn: (req: Request, res: Response) => void | Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = fn(req, res);
    if (result instanceof Promise) {
      result.catch(next);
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
  page: z
    .string()
    .transform(Number)
    .pipe(z.number().int().positive())
    .optional()
    .default("1"),
  limit: z
    .string()
    .transform(Number)
    .pipe(z.number().int().min(1).max(100))
    .optional()
    .default("20"),
});

// Place order (authenticated or guest with email/name)
router.post(
  "/",
  optionalAuth,
  validate(placeOrderSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as Record<string, unknown>;
    const userId = req.user?.userId;
    const guestEmail = body["guest_email"] as string | undefined;
    const guestName = body["guest_name"] as string | undefined;

    if (userId === undefined && (!guestEmail || !guestName)) {
      res.status(400).json({
        success: false,
        error: "VALIDATION_ERROR",
        message: "Guest orders require guest_email and guest_name",
      });
      return;
    }

    const order = await orderService.placeOrder({
      user_id: userId,
      order_type: body["order_type"] as orderService.OrderType,
      items: body["items"] as readonly orderService.PlaceOrderItem[],
      scheduled_time: body["scheduled_time"] as string | undefined,
      delivery_address: body["delivery_address"] as string | undefined,
      notes: body["notes"] as string | undefined,
      promo_code: body["promo_code"] as string | undefined,
      guest_email: guestEmail,
      guest_name: guestName,
    });

    await auditLog(
      userId ?? null,
      "order.place",
      "order",
      (order as Record<string, unknown>)["id"] as number,
      {},
      req.ip,
    );

    res.status(201).json({ success: true, data: order });
  }),
);

// List orders
router.get(
  "/",
  authenticate,
  validate(orderQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const query = req.query as Record<string, string>;
    const status = query["status"];
    const page = query["page"] !== undefined ? parseInt(query["page"], 10) : 1;
    const limit = query["limit"] !== undefined ? parseInt(query["limit"], 10) : 20;

    let userId: number | undefined;
    if (req.user.role === "customer") {
      userId = req.user.userId;
    }

    const result = await orderService.listOrders({
      status,
      userId,
      page,
      limit,
    });
    res.json({
      success: true,
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    });
  }),
);

// Get order detail
router.get(
  "/:id",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const orderId = parseInt(req.params["id"] ?? "0", 10);

    const order = (await orderService.getOrder(orderId)) as Record<string, unknown>;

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

    res.json({ success: true, data: order });
  }),
);

// Update order status
router.patch(
  "/:id/status",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(statusUpdateSchema),
  asyncHandler(async (req, res) => {
    const orderId = parseInt(req.params["id"] ?? "0", 10);
    const body = req.body as { status: orderService.OrderStatus };
    const order = await orderService.updateOrderStatus(orderId, body.status);

    await auditLog(
      req.user?.userId ?? null,
      "order.status_change",
      "order",
      orderId,
      { newStatus: body.status },
      req.ip,
    );

    res.json({ success: true, data: order });
  }),
);

// Public order tracking
router.get(
  "/track/:id",
  asyncHandler(async (req, res) => {
    const orderId = parseInt(req.params["id"] ?? "0", 10);
    const tracking = await orderService.getOrderTracking(orderId);
    res.json({ success: true, data: tracking });
  }),
);

// Reorder
router.post(
  "/:id/reorder",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const orderId = parseInt(req.params["id"] ?? "0", 10);
    const newOrder = await orderService.reorderItems(req.user.userId, orderId);
    res.status(201).json({ success: true, data: newOrder });
  }),
);

export { router as orderRoutes };
// Re-export type for usage in route
export type { OrderStatus } from "@food-ordering/shared";
