import { getDb } from "../db/connection.js";

export async function getSalesReport(params: {
  readonly from?: string;
  readonly to?: string;
  readonly groupBy?: string;
}): Promise<Record<string, unknown>> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";

  const [stats] = await db`
    SELECT
      COUNT(*) as order_count,
      COALESCE(SUM(total), 0) as total_sales,
      COALESCE(AVG(total), 0) as average_order_value,
      COALESCE(SUM(discount), 0) as total_discounts,
      COALESCE(SUM(tax), 0) as total_tax,
      COALESCE(SUM(delivery_fee), 0) as total_delivery_fees
    FROM orders
    WHERE status IN ('completed', 'delivered')
      AND created_at >= ${from} AND created_at <= ${to}
  ` as Array<Record<string, unknown>>;

  // Group format mapping: SQLite strftime to PostgreSQL TO_CHAR
  let groupFormat: string;
  if (params.groupBy === "week") {
    groupFormat = "IYYY-IW";
  } else if (params.groupBy === "month") {
    groupFormat = "YYYY-MM";
  } else {
    groupFormat = "YYYY-MM-DD";
  }

  const dataPoints = await db`
    SELECT
      TO_CHAR(created_at, ${groupFormat}) as period,
      COUNT(*) as orders,
      COALESCE(SUM(total), 0) as revenue
    FROM orders
    WHERE status IN ('completed', 'delivered')
      AND created_at >= ${from} AND created_at <= ${to}
    GROUP BY period
    ORDER BY period
  `;

  return { ...stats, dataPoints, period: { from, to } };
}

export async function getTopProducts(params: {
  readonly from?: string;
  readonly to?: string;
  readonly limit?: number;
}): Promise<readonly Record<string, unknown>[]> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";
  const limit = params.limit ?? 10;

  return await db`
    SELECT
      oi.product_name,
      COUNT(oi.id) as order_count,
      SUM(oi.quantity) as total_quantity,
      SUM(oi.quantity * oi.unit_price) as total_revenue
    FROM order_items oi
    JOIN orders o ON oi.order_id = o.id
    WHERE o.status IN ('completed', 'delivered')
      AND o.created_at >= ${from} AND o.created_at <= ${to}
    GROUP BY oi.product_name
    ORDER BY total_revenue DESC
    LIMIT ${limit}
  ` as readonly Record<string, unknown>[];
}

export async function getCustomerReport(params: {
  readonly from?: string;
  readonly to?: string;
}): Promise<Record<string, unknown>> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";

  const topCustomers = await db`
    SELECT
      u.id, u.name, u.email,
      COUNT(o.id) as order_count,
      COALESCE(SUM(o.total), 0) as total_spend
    FROM orders o
    JOIN users u ON o.user_id = u.id
    WHERE o.status IN ('completed', 'delivered')
      AND o.created_at >= ${from} AND o.created_at <= ${to}
    GROUP BY u.id, u.name, u.email
    ORDER BY total_spend DESC
    LIMIT 20
  ` as readonly Record<string, unknown>[];

  const newVsReturning = await db`
    SELECT
      CASE WHEN order_count = 1 THEN 'new' ELSE 'returning' END as type,
      COUNT(*) as customer_count
    FROM (
      SELECT user_id, COUNT(*) as order_count
      FROM orders
      WHERE status IN ('completed', 'delivered')
        AND created_at >= ${from} AND created_at <= ${to}
      GROUP BY user_id
    ) sub
    GROUP BY type
  `;

  return { topCustomers, newVsReturning };
}

export async function getVatReport(params: {
  readonly from?: string;
  readonly to?: string;
}): Promise<Record<string, unknown>> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";

  const [taxData] = await db`
    SELECT
      COUNT(*) as taxable_orders,
      COALESCE(SUM(subtotal), 0) as total_subtotal,
      COALESCE(SUM(discount), 0) as total_discounts,
      COALESCE(SUM(delivery_fee), 0) as total_delivery_fees,
      COALESCE(SUM(tax), 0) as total_tax_collected,
      COALESCE(SUM(total), 0) as total_gross
    FROM orders
    WHERE status IN ('completed', 'delivered')
      AND created_at >= ${from} AND created_at <= ${to}
  ` as Array<Record<string, unknown>>;

  return { ...taxData, period: { from, to } };
}

export async function getPaymentReport(params: {
  readonly from?: string;
  readonly to?: string;
}): Promise<Record<string, unknown>> {
  const db = getDb();
  const from = params.from ?? "1970-01-01";
  const to = params.to ?? "2099-12-31";

  const byType = await db`
    SELECT
      order_type,
      COUNT(*) as count,
      COALESCE(SUM(total), 0) as revenue
    FROM orders
    WHERE status IN ('completed', 'delivered')
      AND created_at >= ${from} AND created_at <= ${to}
    GROUP BY order_type
  `;

  const [promoUsage] = await db`
    SELECT
      COUNT(*) as orders_with_promo,
      COALESCE(SUM(discount), 0) as total_discount_amount
    FROM orders
    WHERE status IN ('completed', 'delivered')
      AND discount > 0
      AND created_at >= ${from} AND created_at <= ${to}
  ` as Array<Record<string, unknown>>;

  return { byType, promoUsage, period: { from, to } };
}
