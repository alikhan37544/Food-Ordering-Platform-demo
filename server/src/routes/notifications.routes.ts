import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as notificationService from "../services/notification.service.js";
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

const querySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : 20)),
});

// List notifications
router.get(
  "/",
  authenticate,
  validate(querySchema, "query"),
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const query = req.query as { page?: string; limit?: string };
    const page = query.page !== undefined
      ? parseInt(query.page, 10)
      : 1;
    const limit = query.limit !== undefined
      ? parseInt(query.limit, 10)
      : 20;
    const result = await notificationService.listNotifications(
      req.user.userId,
      page,
      limit,
    );
    res.json({
      success: true,
      data: result.notifications,
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    });
  }),
);

// Mark as read
router.patch(
  "/:id/read",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const notifId = parseInt(req.params["id"] ?? "0", 10);
    await notificationService.markAsRead(notifId, req.user.userId);
    res.json({ success: true, message: "Marked as read" });
  }),
);

// Mark all as read
router.patch(
  "/read-all",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    await notificationService.markAllAsRead(req.user.userId);
    res.json({ success: true, message: "All marked as read" });
  }),
);

// Unread count
router.get(
  "/unread-count",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const count = await notificationService.getUnreadCount(req.user.userId);
    res.json({ success: true, data: { count } });
  }),
);

export { router as notificationRoutes };
