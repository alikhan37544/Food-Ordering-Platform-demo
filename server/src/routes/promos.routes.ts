import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as promoService from "../services/promo.service.js";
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

// List promos
router.get(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  asyncHandler(async (req, res) => {
    const promos = await promoService.listPromos();
    res.json({ success: true, data: promos });
  }),
);

// Create promo
router.post(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(createPromoSchema),
  asyncHandler(async (req, res) => {
    const promo = await promoService.createPromo({
      ...(req.body as Record<string, unknown>),
    } as { code: string; discount_type: "percentage" | "fixed"; discount_value: number });
    await auditLog(
      req.user?.userId ?? null,
      "promo.create",
      "promo_code",
      (promo as Record<string, unknown>)["id"] as number,
      {},
      req.ip,
    );
    res.status(201).json({ success: true, data: promo });
  }),
);

// Update promo
router.put(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(updatePromoSchema),
  asyncHandler(async (req, res) => {
    const promoId = parseInt(req.params["id"] ?? "0", 10);
    const promo = await promoService.updatePromo(
      promoId,
      req.body as Record<string, unknown>,
    );
    await auditLog(
      req.user?.userId ?? null,
      "promo.update",
      "promo_code",
      promoId,
      {},
      req.ip,
    );
    res.json({ success: true, data: promo });
  }),
);

// Delete promo (soft)
router.delete(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  asyncHandler(async (req, res) => {
    const promoId = parseInt(req.params["id"] ?? "0", 10);
    await promoService.deletePromo(promoId);
    await auditLog(
      req.user?.userId ?? null,
      "promo.delete",
      "promo_code",
      promoId,
      {},
      req.ip,
    );
    res.json({ success: true, message: "Promo deactivated" });
  }),
);

// Validate promo (public)
router.post(
  "/validate",
  validate(validatePromoSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as {
      code: string;
      subtotal: number;
      userId?: number;
    };
    const result = await promoService.validatePromo({
      code: body.code,
      subtotal: body.subtotal,
      userId: body.userId,
    });
    res.json({ success: true, data: result });
  }),
);

// Get promo by code (public)
router.get(
  "/:code",
  asyncHandler(async (req, res) => {
    const code = req.params["code"] ?? "";
    const promo = await promoService.getPromoByCode(code);
    res.json({ success: true, data: promo });
  }),
);

export { router as promoRoutes };
