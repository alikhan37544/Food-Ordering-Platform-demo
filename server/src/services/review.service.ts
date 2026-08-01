import { getDb } from "../db/connection.js";
import {
  NotFoundError,
  ValidationError,
  ForbiddenError,
  ConflictError,
} from "../utils/AppError.js";

export function listReviews(
  businessId: number,
  page: number,
  limit: number,
): { readonly reviews: readonly Record<string, unknown>[]; readonly total: number } {
  const db = getDb();
  const offset = (page - 1) * limit;

  const total = (
    db
      .prepare(
        "SELECT COUNT(*) as count FROM reviews WHERE business_id = ?",
      )
      .get(businessId) as { count: number }
  ).count;

  const reviews = db
    .prepare(
      `SELECT r.*, u.name AS user_name
       FROM reviews r
       JOIN users u ON r.user_id = u.id
       WHERE r.business_id = ?
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(businessId, limit, offset) as readonly Record<string, unknown>[];

  return { reviews, total };
}

export function createReview(params: {
  readonly order_id: number;
  readonly user_id: number;
  readonly business_id: number;
  readonly rating: number;
  readonly comment?: string;
}): Record<string, unknown> {
  const db = getDb();

  // Validate order
  const order = db
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(params.order_id) as Record<string, unknown> | undefined;

  if (order === undefined) {
    throw new NotFoundError("Order not found");
  }

  if (order["user_id"] !== params.user_id) {
    throw new ForbiddenError("You can only review your own orders");
  }

  const status = order["status"] as string;
  if (status !== "completed" && status !== "delivered") {
    throw new ValidationError(
      "You can only review completed or delivered orders",
    );
  }

  // Check one review per order
  const existing = db
    .prepare("SELECT id FROM reviews WHERE order_id = ?")
    .get(params.order_id);
  if (existing !== undefined) {
    throw new ConflictError(
      "You have already reviewed this order",
    );
  }

  if (params.rating < 1 || params.rating > 5) {
    throw new ValidationError("Rating must be between 1 and 5");
  }

  const result = db
    .prepare(
      `INSERT INTO reviews (order_id, user_id, business_id, rating, comment)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      params.order_id,
      params.user_id,
      params.business_id,
      params.rating,
      params.comment ?? null,
    );

  return db
    .prepare(
      `SELECT r.*, u.name AS user_name
       FROM reviews r JOIN users u ON r.user_id = u.id
       WHERE r.id = ?`,
    )
    .get(result.lastInsertRowid) as Record<string, unknown>;
}

export function getReviewStats(
  businessId: number,
): Record<string, unknown> {
  const db = getDb();

  const stats = db
    .prepare(
      `SELECT
         COUNT(*) as total_reviews,
         AVG(rating) as average_rating,
         SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END) as five_star,
         SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END) as four_star,
         SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END) as three_star,
         SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END) as two_star,
         SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END) as one_star
       FROM reviews
       WHERE business_id = ?`,
    )
    .get(businessId) as Record<string, unknown>;

  return stats;
}
