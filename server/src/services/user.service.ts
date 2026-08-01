import { getDb } from "../db/connection.js";
import { NotFoundError, ValidationError } from "../utils/AppError.js";
import type { UserRole } from "@food-ordering/shared";

export function getUserProfile(
  userId: number,
): Record<string, unknown> {
  const db = getDb();
  const user = db
    .prepare(
      `SELECT id, business_id, email, name, phone, role, loyalty_points, marketing_opt_in, birthday, referral_code, is_active, created_at
       FROM users WHERE id = ?`,
    )
    .get(userId) as Record<string, unknown> | undefined;

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  const addresses = db
    .prepare("SELECT * FROM saved_addresses WHERE user_id = ?")
    .all(userId);

  return { ...user, addresses };
}

export function updateUserProfile(
  userId: number,
  params: {
    readonly name?: string;
    readonly phone?: string;
    readonly marketing_opt_in?: boolean;
    readonly birthday?: string;
  },
): Record<string, unknown> {
  const db = getDb();

  const fields: string[] = [];
  const values: unknown[] = [];

  if (params.name !== undefined) {
    fields.push("name = ?");
    values.push(params.name);
  }
  if (params.phone !== undefined) {
    fields.push("phone = ?");
    values.push(params.phone);
  }
  if (params.marketing_opt_in !== undefined) {
    fields.push("marketing_opt_in = ?");
    values.push(params.marketing_opt_in ? 1 : 0);
  }
  if (params.birthday !== undefined) {
    fields.push("birthday = ?");
    values.push(params.birthday);
  }

  if (fields.length > 0) {
    values.push(userId);
    db.prepare(
      `UPDATE users SET ${fields.join(", ")} WHERE id = ?`,
    ).run(...values);
  }

  return getUserProfile(userId);
}

export function listBusinessUsers(
  businessId: number,
  search?: string,
): readonly Record<string, unknown>[] {
  const db = getDb();

  let query = `SELECT id, email, name, phone, role, loyalty_points, is_active, created_at
               FROM users WHERE business_id = ?`;

  const params: unknown[] = [businessId];

  if (search !== undefined && search.length > 0) {
    query += " AND (name LIKE ? OR email LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }

  query += " ORDER BY created_at DESC";

  return db.prepare(query).all(...params) as readonly Record<string, unknown>[];
}

export function changeUserRole(
  userId: number,
  role: UserRole,
  businessId?: number,
): Record<string, unknown> {
  const db = getDb();
  const user = db
    .prepare("SELECT id FROM users WHERE id = ?")
    .get(userId) as { id: number } | undefined;

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  if (role === "merchant" && businessId === undefined) {
    throw new ValidationError(
      "businessId is required for merchant role",
    );
  }

  db.prepare(
    "UPDATE users SET role = ?, business_id = ? WHERE id = ?",
  ).run(role, businessId ?? null, userId);

  return db
    .prepare(
      `SELECT id, email, name, role, business_id, is_active, created_at
       FROM users WHERE id = ?`,
    )
    .get(userId) as Record<string, unknown>;
}

export function toggleUserSuspension(
  userId: number,
): Record<string, unknown> {
  const db = getDb();
  const user = db
    .prepare("SELECT id, is_active FROM users WHERE id = ?")
    .get(userId) as { id: number; is_active: number } | undefined;

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  const newStatus = user.is_active === 0 ? 1 : 0;
  db.prepare("UPDATE users SET is_active = ? WHERE id = ?").run(
    newStatus,
    userId,
  );

  return db
    .prepare(
      `SELECT id, email, name, role, business_id, is_active, created_at
       FROM users WHERE id = ?`,
    )
    .get(userId) as Record<string, unknown>;
}

export function listAllUsers(
  search?: string,
): readonly Record<string, unknown>[] {
  const db = getDb();
  let query = `SELECT id, email, name, phone, role, loyalty_points, is_active, business_id, created_at
               FROM users WHERE 1=1`;

  const params: unknown[] = [];

  if (search !== undefined && search.length > 0) {
    query += " AND (name LIKE ? OR email LIKE ?)";
    params.push(`%${search}%`, `%${search}%`);
  }

  query += " ORDER BY created_at DESC";

  return db.prepare(query).all(...params) as readonly Record<string, unknown>[];
}
