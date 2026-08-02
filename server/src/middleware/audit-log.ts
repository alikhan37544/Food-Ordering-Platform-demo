import { getDb } from "../db/connection.js";

/**
 * Write an audit log entry asynchronously.
 * Accepts individual parameters instead of the Express Request object
 * so the function can be used outside of request handlers.
 */
export async function auditLog(
  userId: number | null,
  action: string,
  entityType: string,
  entityId: number | null,
  details: Record<string, unknown>,
  ipAddress?: string,
): Promise<void> {
  const db = getDb();

  await db`
    INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
    VALUES (${userId}, ${action}, ${entityType}, ${entityId}, ${db.json(details)}, ${ipAddress ?? null})
  `;
}
