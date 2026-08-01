import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { enforceBusinessScope } from "../middleware/business-scope.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as promoService from "../services/promo.service.js";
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

const createPromoSchema = z.object({
  code: z.string().min(1),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.number().positive(),
  min_order_amount: z.number().min(0).optional(),
  max_uses: z.number().int().positive().optional(),
  is_first_order_only: z.boolean().optional(),
  starts_at: z.string().optional(),
  expires_at: z.string().optional(),
});

const updatePromoSchema = z.object({
  code: z.string().min(1).optional(),
  discount_type: z.enum(["percentage", "fixed"]).optional(),
  discount_value: z.number().positive().optional(),
  min_order_amount: z.number().min(0).optional(),
  max_uses: z.number().int().positive().optional(),
  is_first_order_only: z.boolean().optional(),
  starts_at: z.string().optional(),
  expires_at: z.string().optional(),
  is_active: z.boolean().optional(),
});

const validatePromoSchema = z.object({
  code: z.string().min(1),
  subtotal: z.number().min(0),
  userId: z.number().int().positive().optional(),
});

function getBusinessId(req: Request): number {
  const bId = req.params["businessId"];
  if (bId === undefined) throw new Error("businessId param required");
  return parseInt(bId, 10);
}

// List promos
router.get(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const promos = promoService.listPromos(businessId);
    res.json({ success: true, data: promos });
  }),
);

// Create promo
router.post(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(createPromoSchema),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const promo = promoService.createPromo({
      business_id: businessId,
      ...(req.body as Record<string, unknown>),
    } as { business_id: number; code: string; discount_type: "percentage" | "fixed"; discount_value: number });
    auditLog(req, {
      action: "promo.create",
      entityType: "promo_code",
      entityId: (promo as Record<string, unknown>)["id"] as number,
    });
    res.status(201).json({ success: true, data: promo });
  }),
);

// Update promo
router.put(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(updatePromoSchema),
  asyncHandler((req, res) => {
    const promoId = parseInt(req.params["id"] ?? "0", 10);
    const promo = promoService.updatePromo(
      promoId,
      req.body as Record<string, unknown>,
    );
    auditLog(req, {
      action: "promo.update",
      entityType: "promo_code",
      entityId: promoId,
    });
    res.json({ success: true, data: promo });
  }),
);

// Delete promo (soft)
router.delete(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  asyncHandler((req, res) => {
    const promoId = parseInt(req.params["id"] ?? "0", 10);
    promoService.deletePromo(promoId);
    auditLog(req, {
      action: "promo.delete",
      entityType: "promo_code",
      entityId: promoId,
    });
    res.json({ success: true, message: "Promo deactivated" });
  }),
);

// Validate promo (public)
router.post(
  "/validate",
  validate(validatePromoSchema),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const body = req.body as {
      code: string;
      subtotal: number;
      userId?: number;
    };
    const result = promoService.validatePromo({
      code: body.code,
      subtotal: body.subtotal,
      businessId,
      userId: body.userId,
    });
    res.json({ success: true, data: result });
  }),
);

// Get promo by code (public)
router.get(
  "/:code",
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const code = req.params["code"] ?? "";
    const promo = promoService.getPromoByCode(code, businessId);
    res.json({ success: true, data: promo });
  }),
);

export { router as promoRoutes };
