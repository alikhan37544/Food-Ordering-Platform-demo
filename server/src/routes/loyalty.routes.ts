import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as loyaltyService from "../services/loyalty.service.js";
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

const redeemSchema = z.object({
  points: z.number().int().positive(),
  businessId: z.number().int().positive(),
});

// Get loyalty balance + transactions
router.get(
  "/me",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const result = loyaltyService.getLoyaltyBalance(req.user.userId);
    res.json({ success: true, data: result });
  }),
);

// Redeem points
router.post(
  "/me/redeem",
  authenticate,
  validate(redeemSchema),
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const body = req.body as { points: number; businessId: number };
    const result = loyaltyService.redeemPoints(req.user.userId, {
      points: body.points,
      businessId: body.businessId,
    });
    auditLog(req, {
      action: "loyalty.redeem",
      entityType: "loyalty",
      details: JSON.stringify(body),
    });
    res.json({ success: true, data: result });
  }),
);

// Birthday check
router.post(
  "/birthday-check",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const result = loyaltyService.birthdayCheck(req.user.userId);
    res.json({ success: true, data: result });
  }),
);

// Referral award
router.post(
  "/referral/:code",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const code = req.params["code"] ?? "";
    loyaltyService.awardReferralPoints(code, req.user.userId);
    res.json({ success: true, message: "Referral points awarded" });
  }),
);

export { router as loyaltyRoutes };
