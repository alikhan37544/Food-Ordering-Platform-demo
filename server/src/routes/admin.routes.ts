import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as adminService from "../services/admin.service.js";
import * as businessService from "../services/business.service.js";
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

const auditLogQuerySchema = z.object({
  userId: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
  action: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
  page: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
  limit: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
});

// Dashboard stats
router.get(
  "/dashboard",
  authenticate,
  requireRole("superadmin"),
  asyncHandler(async (req, res) => {
    const stats = await adminService.getDashboardStats();
    res.json({ success: true, data: stats });
  }),
);

// Platform analytics
router.get(
  "/analytics",
  authenticate,
  requireRole("superadmin"),
  asyncHandler(async (req, res) => {
    const analytics = await adminService.getPlatformAnalytics();
    res.json({ success: true, data: analytics });
  }),
);

// Audit logs
router.get(
  "/audit-logs",
  authenticate,
  requireRole("superadmin"),
  validate(auditLogQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as Record<string, string | undefined>;
    const result = await adminService.listAuditLogs({
      userId: query["userId"] !== undefined
        ? parseInt(query["userId"], 10)
        : undefined,
      action: query["action"],
      from: query["from"],
      to: query["to"],
      page: query["page"] !== undefined
        ? parseInt(query["page"], 10)
        : undefined,
      limit: query["limit"] !== undefined
        ? parseInt(query["limit"], 10)
        : undefined,
    });
    res.json({
      success: true,
      data: result.logs,
      total: result.total,
    });
  }),
);

const whiteLabelSchema = z.object({
  primary_color: z.string().min(1).max(50),
  secondary_color: z.string().min(1).max(50),
});

router.get(
  "/businesses",
  authenticate,
  requireRole("superadmin"),
  asyncHandler(async (_req, res) => {
    const businesses = await businessService.listBusinesses();
    res.json({ success: true, data: businesses });
  }),
);

router.get(
  "/businesses/:id",
  authenticate,
  requireRole("superadmin"),
  asyncHandler(async (req, res) => {
    const business = await businessService.getBusinessById(
      Number(req.params.id),
    );
    res.json({ success: true, data: business });
  }),
);

router.put(
  "/businesses/:id/suspend",
  authenticate,
  requireRole("superadmin"),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const business = await businessService.updateBusiness(id, {
      is_active: false,
    });
    res.json({ success: true, data: business });
  }),
);

router.put(
  "/businesses/:id/reactivate",
  authenticate,
  requireRole("superadmin"),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const business = await businessService.updateBusiness(id, {
      is_active: true,
    });
    res.json({ success: true, data: business });
  }),
);

router.put(
  "/businesses/:id/white-label",
  authenticate,
  requireRole("superadmin"),
  validate(whiteLabelSchema, "body"),
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const business = await businessService.updateBusiness(id, {
      primary_color: req.body.primary_color,
      secondary_color: req.body.secondary_color,
    });
    res.json({ success: true, data: business });
  }),
);

export { router as adminRoutes };
