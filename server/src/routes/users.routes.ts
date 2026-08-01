import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as userService from "../services/user.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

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

const updateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
  marketing_opt_in: z.boolean().optional(),
  birthday: z.string().optional(),
});

const roleUpdateSchema = z.object({
  role: z.enum(["customer", "merchant", "superadmin"]),
  businessId: z.number().int().positive().optional(),
});

const searchQuerySchema = z.object({
  search: z.string().optional(),
});

// Get current user profile
router.get(
  "/profile",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const profile = userService.getUserProfile(req.user.userId);
    res.json({ success: true, data: profile });
  }),
);

// Update profile
router.put(
  "/profile",
  authenticate,
  validate(updateProfileSchema),
  asyncHandler((req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const profile = userService.updateUserProfile(
      req.user.userId,
      req.body as Record<string, unknown>,
    );
    res.json({ success: true, data: profile });
  }),
);

// List business users (merchant scoped)
router.get(
  "/:businessId/users",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(searchQuerySchema, "query"),
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const businessId = parseInt(req.params["businessId"] ?? "0", 10);

    // Merchant can only see own business
    if (
      req.user.role === "merchant" &&
      req.user.businessId !== businessId
    ) {
      res.status(403).json({
        success: false,
        error: "FORBIDDEN",
        message: "You can only view your own business users",
      });
      return;
    }

    const search = (req.query as Record<string, string>)["search"];
    const users = userService.listBusinessUsers(businessId, search);
    res.json({ success: true, data: users });
  }),
);

// Admin: change user role
router.put(
  "/admin/users/:id/role",
  authenticate,
  requireRole("superadmin"),
  validate(roleUpdateSchema),
  asyncHandler((req, res) => {
    const userId = parseInt(req.params["id"] ?? "0", 10);
    const body = req.body as {
      role: "customer" | "merchant" | "superadmin";
      businessId?: number;
    };
    const user = userService.changeUserRole(
      userId,
      body.role,
      body.businessId,
    );
    auditLog(req, {
      action: "user.role_change",
      entityType: "user",
      entityId: userId,
      details: JSON.stringify({ newRole: body.role }),
    });
    res.json({ success: true, data: user });
  }),
);

// Admin: suspend/reactivate user
router.put(
  "/admin/users/:id/suspend",
  authenticate,
  requireRole("superadmin"),
  asyncHandler((req, res) => {
    const userId = parseInt(req.params["id"] ?? "0", 10);
    const user = userService.toggleUserSuspension(userId);
    auditLog(req, {
      action: "user.suspend_toggle",
      entityType: "user",
      entityId: userId,
    });
    res.json({ success: true, data: user });
  }),
);

export { router as userRoutes };
