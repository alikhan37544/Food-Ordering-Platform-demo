import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";
import type { Notification, NotificationType } from "@food-ordering/shared";

export function listNotifications(
  userId: number,
  page: number,
  limit: number,
): { readonly notifications: readonly Notification[]; readonly total: number } {
  const db = getDb();
  const offset = (page - 1) * limit;

  const total = (
    db
      .prepare(
        "SELECT COUNT(*) as count FROM notifications WHERE user_id = ?",
      )
      .get(userId) as { count: number }
  ).count;

  const notifications = db
    .prepare(
      `SELECT * FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
    )
    .all(userId, limit, offset) as readonly Notification[];

  return { notifications, total };
}

export function markAsRead(
  notificationId: number,
  userId: number,
): void {
  const db = getDb();
  const result = db
    .prepare(
      "UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?",
    )
    .run(notificationId, userId);

  if (result.changes === 0) {
    throw new NotFoundError("Notification not found");
  }
}

export function markAllAsRead(userId: number): void {
  const db = getDb();
  db.prepare(
    "UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0",
  ).run(userId);
}

export function getUnreadCount(userId: number): number {
  const db = getDb();
  const result = db
    .prepare(
      "SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0",
    )
    .get(userId) as { count: number };

  return result.count;
}

export function createNotification(params: {
  readonly user_id: number;
  readonly business_id?: number;
  readonly title: string;
  readonly body: string;
  readonly type: NotificationType;
  readonly order_id?: number;
}): Record<string, unknown> {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO notifications (user_id, business_id, title, body, type, order_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(
      params.user_id,
      params.business_id ?? null,
      params.title,
      params.body,
      params.type,
      params.order_id ?? null,
    );

  return db
    .prepare("SELECT * FROM notifications WHERE id = ?")
    .get(result.lastInsertRowid) as Record<string, unknown>;
}
