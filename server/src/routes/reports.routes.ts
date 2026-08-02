import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import * as reportService from "../services/report.service.js";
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

const reportQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  groupBy: z.enum(["day", "week", "month"]).optional(),
  limit: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
});

// Sales report
router.get(
  "/sales",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(reportQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as { from?: string; to?: string; groupBy?: string };
    const report = await reportService.getSalesReport({
      from: query.from,
      to: query.to,
      groupBy: query.groupBy,
    });
    res.json({ success: true, data: report });
  }),
);

// Top products report
router.get(
  "/products",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(reportQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as { from?: string; to?: string; limit?: string };
    const report = await reportService.getTopProducts({
      from: query.from,
      to: query.to,
      limit: query.limit !== undefined ? parseInt(query.limit, 10) : undefined,
    });
    res.json({ success: true, data: report });
  }),
);

// Customer report
router.get(
  "/customers",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(reportQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as { from?: string; to?: string };
    const report = await reportService.getCustomerReport({
      from: query.from,
      to: query.to,
    });
    res.json({ success: true, data: report });
  }),
);

// VAT report
router.get(
  "/vat",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(reportQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as { from?: string; to?: string };
    const report = await reportService.getVatReport({
      from: query.from,
      to: query.to,
    });
    res.json({ success: true, data: report });
  }),
);

// Payment report
router.get(
  "/payments",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(reportQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as { from?: string; to?: string };
    const report = await reportService.getPaymentReport({
      from: query.from,
      to: query.to,
    });
    res.json({ success: true, data: report });
  }),
);

export { router as reportRoutes };
