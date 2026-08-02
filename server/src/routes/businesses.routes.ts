import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import * as businessService from "../services/business.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

const updateBusinessSchema = z.object({
  name: z.string().optional(),
  tagline: z.string().optional(),
  primary_color: z.string().optional(),
  secondary_color: z.string().optional(),
  delivery_fee: z.number().optional(),
  free_delivery_threshold: z.number().optional(),
  tax_rate: z.number().optional(),
});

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

// Get the single business
router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const businesses = await businessService.listBusinesses();
    res.json({ success: true, data: businesses[0] });
  }),
);

// Get business config (public)
router.get(
  "/config",
  asyncHandler(async (_req, res) => {
    const config = await businessService.getBusinessConfig("burger-republic");
    res.json({ success: true, data: config });
  }),
);

router.put(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(updateBusinessSchema),
  asyncHandler(async (req, res) => {
    const updated = await businessService.updateBusiness(
      1,
      req.body as Record<string, unknown>,
    );
    res.json({ success: true, data: updated });
  }),
);

export { router as businessRoutes };
