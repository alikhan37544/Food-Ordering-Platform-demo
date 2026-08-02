import { getDb } from "../db/connection.js";
import {
  NotFoundError,
  ValidationError,
  ForbiddenError,
  ConflictError,
} from "../utils/AppError.js";

export async function listReviews(
  page: number,
  limit: number,
): Promise<{ readonly reviews: readonly Record<string, unknown>[]; readonly total: number }> {
  const db = getDb();
  const offset = (page - 1) * limit;

  const [totalRow] = await db`
    SELECT COUNT(*) as count FROM reviews
  ` as Array<{ count: string }>;

  const total = parseInt(totalRow.count, 10);

  const reviews = await db`
    SELECT r.*, u.name AS user_name
    FROM reviews r
    JOIN users u ON r.user_id = u.id
    ORDER BY r.created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  ` as readonly Record<string, unknown>[];

  return { reviews, total };
}

export async function createReview(params: {
  readonly order_id: number;
  readonly user_id: number;
  readonly rating: number;
  readonly comment?: string;
}): Promise<Record<string, unknown>> {
  const db = getDb();

  // Validate order
  const [order] = await db`
    SELECT * FROM orders WHERE id = ${params.order_id}
  ` as Array<Record<string, unknown>> | undefined[];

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
  const [existing] = await db`
    SELECT id FROM reviews WHERE order_id = ${params.order_id}
  `;
  if (existing !== undefined) {
    throw new ConflictError(
      "You have already reviewed this order",
    );
  }

  if (params.rating < 1 || params.rating > 5) {
    throw new ValidationError("Rating must be between 1 and 5");
  }

  const [inserted] = await db`
    INSERT INTO reviews (order_id, user_id, rating, comment)
    VALUES (${params.order_id}, ${params.user_id}, ${params.rating}, ${params.comment ?? null})
    RETURNING id
  `;

  const [review] = await db`
    SELECT r.*, u.name AS user_name
    FROM reviews r JOIN users u ON r.user_id = u.id
    WHERE r.id = ${inserted.id}
  ` as Array<Record<string, unknown>>;

  return review;
}

export async function getReviewStats(): Promise<Record<string, unknown>> {
  const db = getDb();

  const [stats] = await db`
    SELECT
      COUNT(*) as total_reviews,
      AVG(rating)::float as average_rating,
      COALESCE(SUM(CASE WHEN rating = 5 THEN 1 ELSE 0 END), 0) as five_star,
      COALESCE(SUM(CASE WHEN rating = 4 THEN 1 ELSE 0 END), 0) as four_star,
      COALESCE(SUM(CASE WHEN rating = 3 THEN 1 ELSE 0 END), 0) as three_star,
      COALESCE(SUM(CASE WHEN rating = 2 THEN 1 ELSE 0 END), 0) as two_star,
      COALESCE(SUM(CASE WHEN rating = 1 THEN 1 ELSE 0 END), 0) as one_star
    FROM reviews
  ` as Array<Record<string, unknown>>;

  return stats;
}
