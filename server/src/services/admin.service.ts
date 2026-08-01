import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";

export function getDashboardStats(): Record<string, unknown> {
  const db = getDb();

  const totalBusinesses = (
    db
      .prepare("SELECT COUNT(*) as count FROM businesses WHERE is_active = 1")
      .get() as { count: number }
  ).count;

  const totalOrders = (
    db
      .prepare("SELECT COUNT(*) as count FROM orders")
      .get() as { count: number }
  ).count;

  const totalRevenue = (
    db
      .prepare(
        "SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE status IN ('completed', 'delivered')",
      )
      .get() as { total: number }
  ).total;

  const activeUsers = (
    db
      .prepare("SELECT COUNT(*) as count FROM users WHERE is_active = 1")
      .get() as { count: number }
  ).count;

  const ordersToday = (
    db
      .prepare(
        "SELECT COUNT(*) as count FROM orders WHERE date(created_at) = date('now')",
      )
      .get() as { count: number }
  ).count;

  const usersToday = (
    db
      .prepare(
        "SELECT COUNT(*) as count FROM users WHERE date(created_at) = date('now')",
      )
      .get() as { count: number }
  ).count;

  const revenueToday = (
    db
      .prepare(
        `SELECT COALESCE(SUM(total), 0) as total FROM orders
         WHERE status IN ('completed', 'delivered') AND date(created_at) = date('now')`,
      )
      .get() as { total: number }
  ).total;

  return {
    totalBusinesses,
    totalOrders,
    totalRevenue,
    activeUsers,
    ordersToday,
    usersToday,
    revenueToday,
  };
}

export function listAllBusinesses(): readonly Record<string, unknown>[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT b.*,
              (SELECT COUNT(*) FROM orders WHERE business_id = b.id) as order_count,
              (SELECT COALESCE(SUM(total), 0) FROM orders WHERE business_id = b.id AND status IN ('completed','delivered')) as total_revenue
       FROM businesses b
       ORDER BY b.created_at DESC`,
    )
    .all() as readonly Record<string, unknown>[];
}

export function getBusinessDetail(
  businessId: number,
): Record<string, unknown> {
  const db = getDb();
  const business = db
    .prepare("SELECT * FROM businesses WHERE id = ?")
    .get(businessId) as Record<string, unknown> | undefined;

  if (business === undefined) {
    throw new NotFoundError("Business not found");
  }

  const stats = db
    .prepare(
      `SELECT
         COUNT(*) as total_orders,
         COALESCE(SUM(total), 0) as total_revenue,
         COUNT(DISTINCT user_id) as total_customers
       FROM orders
       WHERE business_id = ? AND status IN ('completed','delivered')`,
    )
    .get(businessId) as Record<string, unknown>;

  return { ...business, stats };
}

export function updateWhiteLabel(
  businessId: number,
  params: {
    readonly logo_url?: string;
    readonly primary_color?: string;
    readonly secondary_color?: string;
    readonly email?: string;
  },
): Record<string, unknown> {
  const db = getDb();

  const existing = db
    .prepare("SELECT * FROM businesses WHERE id = ?")
    .get(businessId);
  if (existing === undefined) {
    throw new NotFoundError("Business not found");
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  if (params.logo_url !== undefined) {
    fields.push("logo_url = ?");
    values.push(params.logo_url);
  }
  if (params.primary_color !== undefined) {
    fields.push("primary_color = ?");
    values.push(params.primary_color);
  }
  if (params.secondary_color !== undefined) {
    fields.push("secondary_color = ?");
    values.push(params.secondary_color);
  }
  if (params.email !== undefined) {
    fields.push("email = ?");
    values.push(params.email);
  }

  if (fields.length > 0) {
    values.push(businessId);
    db.prepare(
      `UPDATE businesses SET ${fields.join(", ")} WHERE id = ?`,
    ).run(...values);
  }

  return db
    .prepare("SELECT * FROM businesses WHERE id = ?")
    .get(businessId) as Record<string, unknown>;
}

export function suspendBusiness(businessId: number): void {
  const db = getDb();
  const result = db
    .prepare("UPDATE businesses SET is_active = 0 WHERE id = ?")
    .run(businessId);

  if (result.changes === 0) {
    throw new NotFoundError("Business not found");
  }
}

export function reactivateBusiness(businessId: number): void {
  const db = getDb();
  const result = db
    .prepare("UPDATE businesses SET is_active = 1 WHERE id = ?")
    .run(businessId);

  if (result.changes === 0) {
    throw new NotFoundError("Business not found");
  }
}

export function getPlatformAnalytics(): Record<string, unknown> {
  const db = getDb();

  const ordersOverTime = db
    .prepare(
      `SELECT date(created_at) as date, COUNT(*) as count, COALESCE(SUM(total), 0) as revenue
       FROM orders
       WHERE status IN ('completed','delivered')
       GROUP BY date(created_at)
       ORDER BY date
       LIMIT 90`,
    )
    .all();

  const revenueOverTime = db
    .prepare(
      `SELECT date(created_at) as date, COALESCE(SUM(total), 0) as revenue
       FROM orders
       WHERE status IN ('completed','delivered')
       GROUP BY date(created_at)
       ORDER BY date
       LIMIT 90`,
    )
    .all();

  const businessGrowth = db
    .prepare(
      `SELECT date(created_at) as date, COUNT(*) as count
       FROM businesses
       GROUP BY date(created_at)
       ORDER BY date
       LIMIT 90`,
    )
    .all();

  return { ordersOverTime, revenueOverTime, businessGrowth };
}

export function listAuditLogs(params: {
  readonly userId?: number;
  readonly businessId?: number;
  readonly action?: string;
  readonly from?: string;
  readonly to?: string;
  readonly page?: number;
  readonly limit?: number;
}): { readonly logs: readonly Record<string, unknown>[]; readonly total: number } {
  const db = getDb();
  const page = params.page ?? 1;
  const limit = params.limit ?? 50;
  const offset = (page - 1) * limit;

  let where = "WHERE 1=1";
  const queryParams: unknown[] = [];

  if (params.userId !== undefined) {
    where += " AND a.user_id = ?";
    queryParams.push(params.userId);
  }
  if (params.businessId !== undefined) {
    where += " AND a.business_id = ?";
    queryParams.push(params.businessId);
  }
  if (params.action !== undefined) {
    where += " AND a.action = ?";
    queryParams.push(params.action);
  }
  if (params.from !== undefined) {
    where += " AND a.created_at >= ?";
    queryParams.push(params.from);
  }
  if (params.to !== undefined) {
    where += " AND a.created_at <= ?";
    queryParams.push(params.to);
  }

  const total = (
    db
      .prepare(
        `SELECT COUNT(*) as count FROM audit_logs a ${where}`,
      )
      .get(...queryParams) as { count: number }
  ).count;

  const logs = db
    .prepare(
      `SELECT a.*, u.name AS user_name
       FROM audit_logs a
       LEFT JOIN users u ON a.user_id = u.id
       ${where}
       ORDER BY a.created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(...queryParams, limit, offset) as readonly Record<string, unknown>[];

  return { logs, total };
}
