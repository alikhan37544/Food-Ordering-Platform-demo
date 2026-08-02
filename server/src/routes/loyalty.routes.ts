import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as loyaltyService from "../services/loyalty.service.js";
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

const redeemSchema = z.object({
  points: z.number().int().positive(),
});

// Get loyalty balance + transactions
router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const result = await loyaltyService.getLoyaltyBalance(req.user.userId);
    res.json({ success: true, data: result });
  }),
);

// Redeem points
router.post(
  "/me/redeem",
  authenticate,
  validate(redeemSchema),
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const body = req.body as { points: number };
    const result = await loyaltyService.redeemPoints(req.user.userId, {
      points: body.points,
    });
    await auditLog(
      req.user.userId,
      "loyalty.redeem",
      "loyalty",
      null,
      { points: body.points },
      req.ip,
    );
    res.json({ success: true, data: result });
  }),
);

// Birthday check
router.post(
  "/birthday-check",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const result = await loyaltyService.birthdayCheck(req.user.userId);
    res.json({ success: true, data: result });
  }),
);

// Referral award
router.post(
  "/referral/:code",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const code = req.params["code"] ?? "";
    await loyaltyService.awardReferralPoints(code, req.user.userId);
    res.json({ success: true, message: "Referral points awarded" });
  }),
);

export { router as loyaltyRoutes };
