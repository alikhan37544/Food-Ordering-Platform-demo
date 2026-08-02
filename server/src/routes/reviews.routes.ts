import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as reviewService from "../services/review.service.js";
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

// List reviews (public, paginated)
router.get(
  "/",
  validate(querySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as { page?: string; limit?: string };
    const page = query.page !== undefined
      ? parseInt(query.page, 10)
      : 1;
    const limit = query.limit !== undefined
      ? parseInt(query.limit, 10)
      : 20;
    const result = await reviewService.listReviews(page, limit);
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
  asyncHandler(async (req, res) => {
    if (req.user === undefined) return;
    const orderId = parseInt(req.params["orderId"] ?? "0", 10);
    const body = req.body as { rating: number; comment?: string };

    const review = await reviewService.createReview({
      order_id: orderId,
      user_id: req.user.userId,
      rating: body.rating,
      comment: body.comment,
    });

    await auditLog(
      req.user.userId,
      "review.create",
      "review",
      (review as Record<string, unknown>)["id"] as number,
      {},
      req.ip,
    );

    res.status(201).json({ success: true, data: review });
  }),
);

// Review stats
router.get(
  "/stats",
  asyncHandler(async (req, res) => {
    const stats = await reviewService.getReviewStats();
    res.json({ success: true, data: stats });
  }),
);

export { router as reviewRoutes };
