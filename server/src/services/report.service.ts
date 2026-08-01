import { getDb } from "../db/connection.js";

export function getSalesReport(params: {
  readonly businessId: number;
  readonly from?: string;
  readonly to?: string;
  readonly groupBy?: string;
}): Record<string, unknown> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";

  const stats = db
    .prepare(
      `SELECT
         COUNT(*) as order_count,
         COALESCE(SUM(total), 0) as total_sales,
         COALESCE(AVG(total), 0) as average_order_value,
         COALESCE(SUM(discount), 0) as total_discounts,
         COALESCE(SUM(tax), 0) as total_tax,
         COALESCE(SUM(delivery_fee), 0) as total_delivery_fees
       FROM orders
       WHERE business_id = ? AND status IN ('completed', 'delivered')
         AND created_at >= ? AND created_at <= ?`,
    )
    .get(params.businessId, from, to) as Record<string, unknown>;

  // Grouped data points
  let groupFormat: string;
  if (params.groupBy === "week") {
    groupFormat = "%Y-%W";
  } else if (params.groupBy === "month") {
    groupFormat = "%Y-%m";
  } else {
    groupFormat = "%Y-%m-%d";
  }

  const dataPoints = db
    .prepare(
      `SELECT
         strftime(?, created_at) as period,
         COUNT(*) as orders,
         COALESCE(SUM(total), 0) as revenue
       FROM orders
       WHERE business_id = ? AND status IN ('completed', 'delivered')
         AND created_at >= ? AND created_at <= ?
       GROUP BY period
       ORDER BY period`,
    )
    .all(
      groupFormat,
      params.businessId,
      from,
      to,
    );

  return { ...stats, dataPoints, period: { from, to } };
}

export function getTopProducts(params: {
  readonly businessId: number;
  readonly from?: string;
  readonly to?: string;
  readonly limit?: number;
}): readonly Record<string, unknown>[] {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";
  const limit = params.limit ?? 10;

  return db
    .prepare(
      `SELECT
         oi.product_name,
         COUNT(oi.id) as order_count,
         SUM(oi.quantity) as total_quantity,
         SUM(oi.quantity * oi.unit_price) as total_revenue
       FROM order_items oi
       JOIN orders o ON oi.order_id = o.id
       WHERE o.business_id = ? AND o.status IN ('completed', 'delivered')
         AND o.created_at >= ? AND o.created_at <= ?
       GROUP BY oi.product_name
       ORDER BY total_revenue DESC
       LIMIT ?`,
    )
    .all(params.businessId, from, to, limit) as readonly Record<string, unknown>[];
}

export function getCustomerReport(params: {
  readonly businessId: number;
  readonly from?: string;
  readonly to?: string;
}): Record<string, unknown> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";

  const topCustomers = db
    .prepare(
      `SELECT
         u.id, u.name, u.email,
         COUNT(o.id) as order_count,
         COALESCE(SUM(o.total), 0) as total_spend
       FROM orders o
       JOIN users u ON o.user_id = u.id
       WHERE o.business_id = ? AND o.status IN ('completed', 'delivered')
         AND o.created_at >= ? AND o.created_at <= ?
       GROUP BY u.id
       ORDER BY total_spend DESC
       LIMIT 20`,
    )
    .all(params.businessId, from, to) as readonly Record<string, unknown>[];

  const newVsReturning = db
    .prepare(
      `SELECT
         CASE WHEN order_count = 1 THEN 'new' ELSE 'returning' END as type,
         COUNT(*) as customer_count
       FROM (
         SELECT user_id, COUNT(*) as order_count
         FROM orders
         WHERE business_id = ? AND status IN ('completed', 'delivered')
           AND created_at >= ? AND created_at <= ?
         GROUP BY user_id
       )
       GROUP BY type`,
    )
    .all(params.businessId, from, to);

  return { topCustomers, newVsReturning };
}

export function getVatReport(params: {
  readonly businessId: number;
  readonly from?: string;
  readonly to?: string;
}): Record<string, unknown> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";

  const taxData = db
    .prepare(
      `SELECT
         COUNT(*) as taxable_orders,
         COALESCE(SUM(subtotal), 0) as total_subtotal,
         COALESCE(SUM(discount), 0) as total_discounts,
         COALESCE(SUM(delivery_fee), 0) as total_delivery_fees,
         COALESCE(SUM(tax), 0) as total_tax_collected,
         COALESCE(SUM(total), 0) as total_gross
       FROM orders
       WHERE business_id = ? AND status IN ('completed', 'delivered')
         AND created_at >= ? AND created_at <= ?`,
    )
    .get(params.businessId, from, to) as Record<string, unknown>;

  return { ...taxData, period: { from, to } };
}

export function getPaymentReport(params: {
  readonly businessId: number;
  readonly from?: string;
  readonly to?: string;
}): Record<string, unknown> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";

  const byType = db
    .prepare(
      `SELECT
         order_type,
         COUNT(*) as count,
         COALESCE(SUM(total), 0) as revenue
       FROM orders
       WHERE business_id = ? AND status IN ('completed', 'delivered')
         AND created_at >= ? AND created_at <= ?
       GROUP BY order_type`,
    )
    .all(params.businessId, from, to);

  const promoUsage = db
    .prepare(
      `SELECT
         COUNT(*) as orders_with_promo,
         COALESCE(SUM(discount), 0) as total_discount_amount
       FROM orders
       WHERE business_id = ? AND status IN ('completed', 'delivered')
         AND discount > 0
         AND created_at >= ? AND created_at <= ?`,
    )
    .get(params.businessId, from, to);

  return { byType, promoUsage, period: { from, to } };
}
