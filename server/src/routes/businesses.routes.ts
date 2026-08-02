import { Router } from "express";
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

export { router as businessRoutes };
