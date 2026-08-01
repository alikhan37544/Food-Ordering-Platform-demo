import { Router } from "express";
import { z } from "zod";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as businessService from "../services/business.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

// no-excuse-ok: catch — route handler boundary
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

const createBusinessSchema = z.object({
  name: z.string().min(1),
  primary_color: z.string().optional(),
  secondary_color: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  opening_hours: z.string().optional(),
  delivery_radius_km: z.number().positive().optional(),
  delivery_fee: z.number().min(0).optional(),
  free_delivery_threshold: z.number().min(0).optional(),
  min_order_amount: z.number().min(0).optional(),
  tax_rate: z.number().min(0).optional(),
});

const updateBusinessSchema = z.object({
  name: z.string().min(1).optional(),
  primary_color: z.string().optional(),
  secondary_color: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  opening_hours: z.string().optional(),
  delivery_radius_km: z.number().positive().optional(),
  delivery_fee: z.number().min(0).optional(),
  free_delivery_threshold: z.number().min(0).optional(),
  min_order_amount: z.number().min(0).optional(),
  tax_rate: z.number().min(0).optional(),
});

// Public routes
router.get(
  "/",
  asyncHandler((_req, res) => {
    const businesses = businessService.listBusinesses();
    res.json({ success: true, data: businesses });
  }),
);

router.get(
  "/:slug",
  asyncHandler((req, res) => {
    const business = businessService.getBusinessBySlug(
      req.params["slug"] ?? "",
    );
    res.json({ success: true, data: business });
  }),
);

router.get(
  "/:slug/config",
  asyncHandler((req, res) => {
    const config = businessService.getBusinessConfig(
      req.params["slug"] ?? "",
    );
    res.json({ success: true, data: config });
  }),
);

// Protected routes
router.post(
  "/",
  authenticate,
  requireRole("superadmin"),
  validate(createBusinessSchema),
  asyncHandler((req, res) => {
    const business = businessService.createBusiness(
      req.body as Record<string, unknown> & { name: string },
    );
    auditLog(req, {
      action: "business.create",
      entityType: "business",
      entityId: (business as Record<string, unknown>)["id"] as number,
    });
    res.status(201).json({ success: true, data: business });
  }),
);

router.put(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(updateBusinessSchema),
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const businessId = parseInt(req.params["id"] ?? "0", 10);

    // Merchant can only update own business
    if (
      req.user.role === "merchant" &&
      req.user.businessId !== businessId
    ) {
      res.status(403).json({
        success: false,
        error: "FORBIDDEN",
        message: "You can only update your own business",
      });
      return;
    }

    const business = businessService.updateBusiness(
      businessId,
      req.body as Record<string, unknown>,
    );
    auditLog(req, {
      action: "business.update",
      entityType: "business",
      entityId: businessId,
    });
    res.json({ success: true, data: business });
  }),
);

router.delete(
  "/:id",
  authenticate,
  requireRole("superadmin"),
  asyncHandler((req, res) => {
    const businessId = parseInt(req.params["id"] ?? "0", 10);
    businessService.deleteBusiness(businessId);
    auditLog(req, {
      action: "business.delete",
      entityType: "business",
      entityId: businessId,
    });
    res.json({ success: true, message: "Business deactivated" });
  }),
);

export { router as businessRoutes };
