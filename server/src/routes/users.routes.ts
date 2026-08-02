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
  fn: (req: Request, res: Response) => void | Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = fn(req, res);
    if (result instanceof Promise) {
      result.catch(next);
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
});

const searchQuerySchema = z.object({
  search: z.string().optional(),
});

// Get current user profile
router.get(
  "/profile",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const profile = await userService.getUserProfile(req.user.userId);
    res.json({ success: true, data: profile });
  }),
);

// Update profile
router.put(
  "/profile",
  authenticate,
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const profile = await userService.updateUserProfile(
      req.user.userId,
      req.body as Record<string, unknown>,
    );
    res.json({ success: true, data: profile });
  }),
);

// Admin: change user role
router.put(
  "/admin/users/:id/role",
  authenticate,
  requireRole("superadmin"),
  validate(roleUpdateSchema),
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.params["id"] ?? "0", 10);
    const body = req.body as {
      role: "customer" | "merchant" | "superadmin";
    };
    const user = await userService.changeUserRole(
      userId,
      body.role,
    );
    await auditLog(
      req.user?.userId ?? null,
      "user.role_change",
      "user",
      userId,
      { newRole: body.role },
      req.ip,
    );
    res.json({ success: true, data: user });
  }),
);

// Admin: suspend/reactivate user
router.put(
  "/admin/users/:id/suspend",
  authenticate,
  requireRole("superadmin"),
  asyncHandler(async (req, res) => {
    const userId = parseInt(req.params["id"] ?? "0", 10);
    const user = await userService.toggleUserSuspension(userId);
    await auditLog(
      req.user?.userId ?? null,
      "user.suspend_toggle",
      "user",
      userId,
      {},
      req.ip,
    );
    res.json({ success: true, data: user });
  }),
);

// List all users (admin)
router.get(
  "/admin/users",
  authenticate,
  requireRole("superadmin"),
  validate(searchQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const search = (req.query as Record<string, string>)["search"];
    const users = await userService.listAllUsers(search);
    res.json({ success: true, data: users });
  }),
);

export { router as userRoutes };
