import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as adminService from "../services/admin.service.js";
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

const auditLogQuerySchema = z.object({
  userId: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
  businessId: z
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

const whiteLabelSchema = z.object({
  logo_url: z.string().optional(),
  primary_color: z.string().optional(),
  secondary_color: z.string().optional(),
  email: z.string().email().optional(),
});

// Dashboard stats
router.get(
  "/dashboard",
  authenticate,
  requireRole("superadmin"),
  asyncHandler((req, res) => {
    const stats = adminService.getDashboardStats();
    res.json({ success: true, data: stats });
  }),
);

// List all businesses
router.get(
  "/businesses",
  authenticate,
  requireRole("superadmin"),
  asyncHandler((_req, res) => {
    const businesses = adminService.listAllBusinesses();
    res.json({ success: true, data: businesses });
  }),
);

// Get business detail
router.get(
  "/businesses/:id",
  authenticate,
  requireRole("superadmin"),
  asyncHandler((req, res) => {
    const businessId = parseInt(req.params["id"] ?? "0", 10);
    const detail = adminService.getBusinessDetail(businessId);
    res.json({ success: true, data: detail });
  }),
);

// Update white label
router.put(
  "/businesses/:id/white-label",
  authenticate,
  requireRole("superadmin"),
  validate(whiteLabelSchema),
  asyncHandler((req, res) => {
    const businessId = parseInt(req.params["id"] ?? "0", 10);
    const result = adminService.updateWhiteLabel(
      businessId,
      req.body as Record<string, unknown>,
    );
    auditLog(req, {
      action: "admin.white_label",
      entityType: "business",
      entityId: businessId,
    });
    res.json({ success: true, data: result });
  }),
);

// Suspend business
router.post(
  "/businesses/:id/suspend",
  authenticate,
  requireRole("superadmin"),
  asyncHandler((req, res) => {
    const businessId = parseInt(req.params["id"] ?? "0", 10);
    adminService.suspendBusiness(businessId);
    auditLog(req, {
      action: "admin.suspend",
      entityType: "business",
      entityId: businessId,
    });
    res.json({ success: true, message: "Business suspended" });
  }),
);

// Reactivate business
router.post(
  "/businesses/:id/reactivate",
  authenticate,
  requireRole("superadmin"),
  asyncHandler((req, res) => {
    const businessId = parseInt(req.params["id"] ?? "0", 10);
    adminService.reactivateBusiness(businessId);
    auditLog(req, {
      action: "admin.reactivate",
      entityType: "business",
      entityId: businessId,
    });
    res.json({ success: true, message: "Business reactivated" });
  }),
);

// Platform analytics
router.get(
  "/analytics",
  authenticate,
  requireRole("superadmin"),
  asyncHandler((_req, res) => {
    const analytics = adminService.getPlatformAnalytics();
    res.json({ success: true, data: analytics });
  }),
);

// Audit logs
router.get(
  "/audit-logs",
  authenticate,
  requireRole("superadmin"),
  validate(auditLogQuerySchema, "query"),
  asyncHandler((req, res) => {
    const query = req.query as Record<string, string | undefined>;
    const result = adminService.listAuditLogs({
      userId: query["userId"] !== undefined
        ? parseInt(query["userId"], 10)
        : undefined,
      businessId: query["businessId"] !== undefined
        ? parseInt(query["businessId"], 10)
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

export { router as adminRoutes };
