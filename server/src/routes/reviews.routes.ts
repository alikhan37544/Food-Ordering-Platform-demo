import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as reviewService from "../services/review.service.js";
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

const createReviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().optional(),
});

const querySchema = z.object({
  page: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : 1)),
  limit: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : 20)),
});

function getBusinessId(req: Request): number {
  const bId = req.params["businessId"];
  if (bId === undefined) throw new Error("businessId param required");
  return parseInt(bId, 10);
}

// List reviews (public, paginated)
router.get(
  "/",
  validate(querySchema, "query"),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const query = req.query as { page?: string; limit?: string };
    const page = query.page !== undefined
      ? parseInt(query.page, 10)
      : 1;
    const limit = query.limit !== undefined
      ? parseInt(query.limit, 10)
      : 20;
    const result = reviewService.listReviews(businessId, page, limit);
    res.json({
      success: true,
      data: result.reviews,
      total: result.total,
      page,
      limit,
      totalPages: Math.ceil(result.total / limit),
    });
  }),
);

// Create review
router.post(
  "/:orderId/review",
  authenticate,
  validate(createReviewSchema),
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const businessId = getBusinessId(req);
    const orderId = parseInt(req.params["orderId"] ?? "0", 10);
    const body = req.body as { rating: number; comment?: string };

    const review = reviewService.createReview({
      order_id: orderId,
      user_id: req.user.userId,
      business_id: businessId,
      rating: body.rating,
      comment: body.comment,
    });

    auditLog(req, {
      action: "review.create",
      entityType: "review",
      entityId: (review as Record<string, unknown>)["id"] as number,
    });

    res.status(201).json({ success: true, data: review });
  }),
);

// Review stats
router.get(
  "/stats",
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const stats = reviewService.getReviewStats(businessId);
    res.json({ success: true, data: stats });
  }),
);

export { router as reviewRoutes };
