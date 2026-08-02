import { getDb } from "../db/connection.js";

export async function getDashboardStats(): Promise<Record<string, unknown>> {
  const db = getDb();

  const [totalOrders] = await db`
    SELECT COUNT(*) as count FROM orders
  ` as Array<{ count: string }>;

  const [totalRevenue] = await db`
    SELECT COALESCE(SUM(total), 0) as total FROM orders WHERE status IN ('completed', 'delivered')
  ` as Array<{ total: number }>;

  const [activeUsers] = await db`
    SELECT COUNT(*) as count FROM users WHERE is_active = TRUE
  ` as Array<{ count: string }>;

  const [ordersToday] = await db`
    SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = CURRENT_DATE
  ` as Array<{ count: string }>;

  const [usersToday] = await db`
    SELECT COUNT(*) as count FROM users WHERE DATE(created_at) = CURRENT_DATE
  ` as Array<{ count: string }>;

  const [revenueToday] = await db`
    SELECT COALESCE(SUM(total), 0) as total FROM orders
    WHERE status IN ('completed', 'delivered') AND DATE(created_at) = CURRENT_DATE
  ` as Array<{ total: number }>;

  return {
    total_orders: parseInt(totalOrders.count, 10),
    total_revenue: totalRevenue,
    active_users: parseInt(activeUsers.count, 10),
    orders_today: parseInt(ordersToday.count, 10),
    users_today: parseInt(usersToday.count, 10),
    revenue_today: revenueToday,
    total_businesses: 1,
    recent_businesses: [
      {
        id: 1,
        name: "Burger Republic",
        slug: "burger-republic",
        is_active: true,
        created_at: new Date().toISOString(),
      },
    ],
  };
}

export async function getPlatformAnalytics(): Promise<Record<string, unknown>> {
  const db = getDb();

  const ordersOverTime = await db`
    SELECT DATE(created_at) as date, COUNT(*) as count, COALESCE(SUM(total), 0) as revenue
    FROM orders
    WHERE status IN ('completed', 'delivered')
    GROUP BY DATE(created_at)
    ORDER BY date
    LIMIT 90
  `;

  const revenueOverTime = await db`
    SELECT DATE(created_at) as date, COALESCE(SUM(total), 0) as revenue
    FROM orders
    WHERE status IN ('completed', 'delivered')
    GROUP BY DATE(created_at)
    ORDER BY date
    LIMIT 90
  `;

  return { ordersOverTime, revenueOverTime };
}

export async function listAuditLogs(params: {
  readonly userId?: number;
  readonly action?: string;
  readonly from?: string;
  readonly to?: string;
  readonly page?: number;
  readonly limit?: number;
}): Promise<{ readonly logs: readonly Record<string, unknown>[]; readonly total: number }> {
  const db = getDb();
  const page = params.page ?? 1;
  const limit = params.limit ?? 50;
  const offset = (page - 1) * limit;

  // Build dynamic WHERE clause using progressive template
  let whereClause = db`WHERE 1=1`;
  let countClause = db`WHERE 1=1`;
  const conditions: Array<ReturnType<typeof db>> = [];

  if (params.userId !== undefined) {
    conditions.push(db`AND a.user_id = ${params.userId}`);
  }
  if (params.action !== undefined) {
    conditions.push(db`AND a.action = ${params.action}`);
  }
  if (params.from !== undefined) {
    conditions.push(db`AND a.created_at >= ${params.from}`);
  }
  if (params.to !== undefined) {
    conditions.push(db`AND a.created_at <= ${params.to}`);
  }

  for (const cond of conditions) {
    whereClause = db`${whereClause} ${cond}`;
    countClause = db`${countClause} ${cond}`;
  }

  const [totalRow] = await db`
    SELECT COUNT(*) as count FROM audit_logs a ${countClause}
  ` as Array<{ count: string }>;
  const total = parseInt(totalRow.count, 10);

  const logs = await db`
    SELECT a.*, u.name AS user_name
    FROM audit_logs a
    LEFT JOIN users u ON a.user_id = u.id
    ${whereClause}
    ORDER BY a.created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  ` as readonly Record<string, unknown>[];

  return { logs, total };
}
