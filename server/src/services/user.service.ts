import { getDb } from "../db/connection.js";
import { NotFoundError, ValidationError } from "../utils/AppError.js";
import type { UserRole } from "@food-ordering/shared";

export async function getUserProfile(
  userId: number,
): Promise<Record<string, unknown>> {
  const db = getDb();
  const [user] = await db`
    SELECT id, email, name, phone, role, loyalty_points, marketing_opt_in, birthday, referral_code, is_active, created_at
    FROM users WHERE id = ${userId}
  ` as Array<Record<string, unknown>> | undefined[];

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  const addresses = await db`
    SELECT * FROM saved_addresses WHERE user_id = ${userId}
  `;

  return { ...user, addresses };
}

export async function updateUserProfile(
  userId: number,
  params: {
    readonly name?: string;
    readonly phone?: string;
    readonly marketing_opt_in?: boolean;
    readonly birthday?: string;
  },
): Promise<Record<string, unknown>> {
  const db = getDb();

  let setClause = db``;
  let hasField = false;

  if (params.name !== undefined) {
    setClause = hasField ? db`${setClause}, name = ${params.name}` : db`name = ${params.name}`;
    hasField = true;
  }
  if (params.phone !== undefined) {
    setClause = hasField ? db`${setClause}, phone = ${params.phone}` : db`phone = ${params.phone}`;
    hasField = true;
  }
  if (params.marketing_opt_in !== undefined) {
    setClause = hasField ? db`${setClause}, marketing_opt_in = ${params.marketing_opt_in}` : db`marketing_opt_in = ${params.marketing_opt_in}`;
    hasField = true;
  }
  if (params.birthday !== undefined) {
    setClause = hasField ? db`${setClause}, birthday = ${params.birthday}` : db`birthday = ${params.birthday}`;
    hasField = true;
  }

  if (hasField) {
    await db`UPDATE users SET ${setClause} WHERE id = ${userId}`;
  }

  return getUserProfile(userId);
}

export async function listAllUsers(
  search?: string,
): Promise<readonly Record<string, unknown>[]> {
  const db = getDb();

  let query = db`
    SELECT id, email, name, phone, role, loyalty_points, is_active, created_at
    FROM users WHERE 1=1
  `;

  if (search !== undefined && search.length > 0) {
    query = db`${query} AND (name ILIKE ${`%${search}%`} OR email ILIKE ${`%${search}%`})`;
  }

  query = db`${query} ORDER BY created_at DESC`;

  return await query as readonly Record<string, unknown>[];
}

export async function changeUserRole(
  userId: number,
  role: UserRole,
): Promise<Record<string, unknown>> {
  const db = getDb();
  const [user] = await db`
    SELECT id FROM users WHERE id = ${userId}
  ` as Array<{ id: number }> | undefined[];

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  if (role === "merchant") {
    throw new ValidationError(
      "Merchant role is deprecated in single-business mode",
    );
  }

  await db`UPDATE users SET role = ${role} WHERE id = ${userId}`;

  const [updated] = await db`
    SELECT id, email, name, role, is_active, created_at
    FROM users WHERE id = ${userId}
  ` as Array<Record<string, unknown>>;

  return updated;
}

export async function toggleUserSuspension(
  userId: number,
): Promise<Record<string, unknown>> {
  const db = getDb();
  const [user] = await db`
    SELECT id, is_active FROM users WHERE id = ${userId}
  ` as Array<{ id: number; is_active: boolean }> | undefined[];

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  const newStatus = !user.is_active;
  await db`UPDATE users SET is_active = ${newStatus} WHERE id = ${userId}`;

  const [updated] = await db`
    SELECT id, email, name, role, is_active, created_at
    FROM users WHERE id = ${userId}
  ` as Array<Record<string, unknown>>;

  return updated;
}
