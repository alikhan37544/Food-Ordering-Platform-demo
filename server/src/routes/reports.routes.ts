import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { enforceBusinessScope } from "../middleware/business-scope.js";
import { validate } from "../middleware/validate.js";
import * as reportService from "../services/report.service.js";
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

const reportQuerySchema = z.object({
  from: z.string().optional(),
  to: z.string().optional(),
  groupBy: z.enum(["day", "week", "month"]).optional(),
  limit: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
});

function getBusinessId(req: Request): number {
  const bId = req.params["businessId"];
  if (bId === undefined) throw new Error("businessId param required");
  return parseInt(bId, 10);
}

// Sales report
router.get(
  "/sales",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(reportQuerySchema, "query"),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const query = req.query as { from?: string; to?: string; groupBy?: string };
    const report = reportService.getSalesReport({
      businessId,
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
  enforceBusinessScope,
  validate(reportQuerySchema, "query"),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const query = req.query as { from?: string; to?: string; limit?: string };
    const report = reportService.getTopProducts({
      businessId,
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
  enforceBusinessScope,
  validate(reportQuerySchema, "query"),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const query = req.query as { from?: string; to?: string };
    const report = reportService.getCustomerReport({
      businessId,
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
  enforceBusinessScope,
  validate(reportQuerySchema, "query"),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const query = req.query as { from?: string; to?: string };
    const report = reportService.getVatReport({
      businessId,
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
  enforceBusinessScope,
  validate(reportQuerySchema, "query"),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const query = req.query as { from?: string; to?: string };
    const report = reportService.getPaymentReport({
      businessId,
      from: query.from,
      to: query.to,
    });
    res.json({ success: true, data: report });
  }),
);

export { router as reportRoutes };
