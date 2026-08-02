import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";
import type { Notification, NotificationType } from "@food-ordering/shared";

export async function listNotifications(
  userId: number,
  page: number,
  limit: number,
): Promise<{ readonly notifications: readonly Notification[]; readonly total: number }> {
  const db = getDb();
  const offset = (page - 1) * limit;

  const [totalRow] = await db`
    SELECT COUNT(*) as count FROM notifications WHERE user_id = ${userId}
  ` as Array<{ count: string }>;

  const total = parseInt(totalRow.count, 10);

  const notifications = await db`
    SELECT * FROM notifications
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  ` as readonly Notification[];

  return { notifications, total };
}

export async function markAsRead(
  notificationId: number,
  userId: number,
): Promise<void> {
  const db = getDb();
  const [updated] = await db`
    UPDATE notifications SET is_read = TRUE WHERE id = ${notificationId} AND user_id = ${userId} RETURNING id
  ` as Array<{ id: number }> | undefined[];

  if (updated === undefined) {
    throw new NotFoundError("Notification not found");
  }
}

export async function markAllAsRead(userId: number): Promise<void> {
  const db = getDb();
  await db`
    UPDATE notifications SET is_read = TRUE WHERE user_id = ${userId} AND is_read = FALSE
  `;
}

export async function getUnreadCount(userId: number): Promise<number> {
  const db = getDb();
  const [result] = await db`
    SELECT COUNT(*) as count FROM notifications WHERE user_id = ${userId} AND is_read = FALSE
  ` as Array<{ count: string }>;

  return parseInt(result.count, 10);
}

export async function createNotification(params: {
  readonly user_id: number;
  readonly title: string;
  readonly body: string;
  readonly type: NotificationType;
  readonly order_id?: number;
}): Promise<Record<string, unknown>> {
  const db = getDb();

  const [inserted] = await db`
    INSERT INTO notifications (user_id, title, body, type, order_id)
    VALUES (${params.user_id}, ${params.title}, ${params.body}, ${params.type}, ${params.order_id ?? null})
    RETURNING id
  `;

  const [notification] = await db`
    SELECT * FROM notifications WHERE id = ${inserted.id}
  ` as Array<Record<string, unknown>>;

  return notification;
}
