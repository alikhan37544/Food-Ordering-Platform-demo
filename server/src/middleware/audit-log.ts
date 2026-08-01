import type { Request } from "express";
import { getDb } from "../db/connection.js";

export interface AuditLogParams {
  readonly action: string;
  readonly entityType: string;
  readonly entityId?: number | null;
  readonly details?: string;
}

export function auditLog(
  req: Request,
  params: AuditLogParams,
): void {
  const db = getDb();
  const userId = req.user?.userId ?? null;
  const businessId = req.user?.businessId ?? null;
  const ip = req.ip ?? null;

  db.prepare(
    `INSERT INTO audit_logs (user_id, business_id, action, entity_type, entity_id, details, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    userId,
    businessId,
    params.action,
    params.entityType,
    params.entityId ?? null,
    params.details ?? "{}",
    ip,
  );
}
