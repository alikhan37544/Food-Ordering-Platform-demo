import { getDb } from "../db/connection.js";
import { hashPasswordSync, comparePasswordSync } from "../utils/password.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt.js";
import type { JwtPayload, RefreshPayload } from "../utils/jwt.js";
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
  ForbiddenError,
} from "../utils/AppError.js";
import type { UserRole } from "@food-ordering/shared";

function generateReferralCode(): string {
  return `REF-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

export function registerUser(params: {
  readonly email: string;
  readonly name: string;
  readonly password: string;
  readonly phone?: string;
  readonly referralCode?: string;
  readonly role?: UserRole;
  readonly businessId?: number;
}): { readonly token: string; readonly refreshToken: string; readonly user: Record<string, unknown> } {
  const db = getDb();

  // Check email uniqueness
  const existing = db
    .prepare("SELECT id FROM users WHERE email = ?")
    .get(params.email);
  if (existing !== undefined) {
    throw new ConflictError("Email already registered");
  }

  const passwordHash = hashPasswordSync(params.password);
  const code = generateReferralCode();

  let referredBy: number | null = null;
  if (params.referralCode !== undefined) {
    const referrer = db
      .prepare("SELECT id FROM users WHERE referral_code = ?")
      .get(params.referralCode) as { id: number } | undefined;
    if (referrer !== undefined) {
      referredBy = referrer.id;
    }
  }

  const result = db
    .prepare(
      `INSERT INTO users (email, name, password_hash, phone, role, referral_code, referred_by, business_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      params.email,
      params.name,
      passwordHash,
      params.phone ?? null,
      params.role ?? "customer",
      code,
      referredBy,
      params.businessId ?? null,
    );

  const userId = result.lastInsertRowid as number;

  // Award referral points if referred
  if (referredBy !== null) {
    // Award 100 to referrer
    db.prepare(
      "UPDATE users SET loyalty_points = loyalty_points + 100 WHERE id = ?",
    ).run(referredBy);
    db.prepare(
      `INSERT INTO loyalty_transactions (user_id, business_id, points, type, description)
       VALUES (?, 1, 100, 'referral', 'Referral bonus for new user signup')`,
    ).run(referredBy);
    // Award 100 to new user
    db.prepare(
      "UPDATE users SET loyalty_points = loyalty_points + 100 WHERE id = ?",
    ).run(userId);
    db.prepare(
      `INSERT INTO loyalty_transactions (user_id, business_id, points, type, description)
       VALUES (?, 1, 100, 'referral', 'Welcome referral bonus')`,
    ).run(userId);
  }

  const tokenPayload: JwtPayload = {
    userId,
    role: (params.role ?? "customer") as UserRole,
    businessId: params.businessId ?? null,
  };

  const token = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken({
    userId,
    type: "refresh",
  });

  const user = db
    .prepare(
      `SELECT id, email, name, phone, role, loyalty_points, marketing_opt_in, birthday, referral_code, business_id, created_at
       FROM users WHERE id = ?`,
    )
    .get(userId) as Record<string, unknown>;

  return { token, refreshToken, user };
}

export function loginUser(email: string, password: string): {
  readonly token: string;
  readonly refreshToken: string;
  readonly user: Record<string, unknown>;
} {
  const db = getDb();

  const user = db
    .prepare(
      `SELECT u.*, b.is_active AS business_is_active
       FROM users u LEFT JOIN businesses b ON u.business_id = b.id
       WHERE u.email = ? AND u.is_active = 1`,
    )
    .get(email) as Record<string, unknown> | undefined;

  if (user === undefined) {
    throw new UnauthorizedError("Invalid email or password");
  }

  const passwordValid = comparePasswordSync(
    password,
    user["password_hash"] as string,
  );
  if (!passwordValid) {
    throw new UnauthorizedError("Invalid email or password");
  }

  // Check if associated business is active
  if (
    user["business_id"] !== null &&
    user["business_is_active"] !== null &&
    (user["business_is_active"] as number) === 0
  ) {
    throw new ForbiddenError(
      "Your business account has been suspended",
    );
  }

  const userId = user["id"] as number;
  const role = user["role"] as UserRole;
  const businessId = user["business_id"] as number | null;

  const tokenPayload: JwtPayload = { userId, role, businessId };
  const token = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken({ userId, type: "refresh" });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash: _, business_is_active: __, ...safeUser } = user;

  return { token, refreshToken, user: safeUser };
}

export function refreshAccessToken(
  refreshTokenStr: string,
): { readonly token: string } {
  const payload = verifyRefreshToken(refreshTokenStr);

  const db = getDb();
  const user = db
    .prepare("SELECT id, role, business_id FROM users WHERE id = ?")
    .get(payload.userId) as
    | { id: number; role: UserRole; business_id: number | null }
    | undefined;

  if (user === undefined) {
    throw new UnauthorizedError("User not found");
  }

  const tokenPayload: JwtPayload = {
    userId: user.id,
    role: user.role,
    businessId: user.business_id,
  };

  const token = signAccessToken(tokenPayload);
  return { token };
}

export function getCurrentUser(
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

  return user;
}

export function changePassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
): void {
  const db = getDb();
  const user = db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get(userId) as { password_hash: string } | undefined;

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  const valid = comparePasswordSync(currentPassword, user.password_hash);
  if (!valid) {
    throw new UnauthorizedError("Current password is incorrect");
  }

  const newHash = hashPasswordSync(newPassword);
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
    newHash,
    userId,
  );
}

export function findOrCreateGoogleUser(params: {
  readonly email: string;
  readonly name: string;
}): {
  readonly token: string;
  readonly refreshToken: string;
  readonly user: Record<string, unknown>;
} {
  const db = getDb();
  const existing = db
    .prepare(
      `SELECT id, email, name, phone, role, loyalty_points, marketing_opt_in, birthday, referral_code, business_id, created_at
       FROM users WHERE email = ?`,
    )
    .get(params.email) as Record<string, unknown> | undefined;

  if (existing !== undefined) {
    const userId = existing["id"] as number;
    const role = existing["role"] as UserRole;
    const businessId = existing["business_id"] as number | null;

    const tokenPayload: JwtPayload = { userId, role, businessId };
    const token = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken({ userId, type: "refresh" });
    return { token, refreshToken, user: existing };
  }

  // Create new user with a random password
  const randomPass = Math.random().toString(36).slice(2) +
    Math.random().toString(36).slice(2);
  return registerUser({
    email: params.email,
    name: params.name,
    password: randomPass,
    role: "customer",
  });
}
