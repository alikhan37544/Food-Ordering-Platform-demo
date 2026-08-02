import { getDb } from "../db/connection.js";
import { hashPasswordSync, comparePasswordSync } from "../utils/password.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt.js";
import type { JwtPayload, RefreshPayload } from "../utils/jwt.js";
import {
  ConflictError,
  UnauthorizedError,
  NotFoundError,
} from "../utils/AppError.js";
import type { UserRole } from "@food-ordering/shared";

function generateReferralCode(): string {
  return `REF-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
}

export async function registerUser(params: {
  readonly email: string;
  readonly name: string;
  readonly password: string;
  readonly phone?: string;
  readonly referralCode?: string;
  readonly role?: UserRole;
}): Promise<{ readonly token: string; readonly refreshToken: string; readonly user: Record<string, unknown> }> {
  const db = getDb();

  // Check email uniqueness
  const [existing] = await db`SELECT id FROM users WHERE email = ${params.email}`;
  if (existing !== undefined) {
    throw new ConflictError("Email already registered");
  }

  const passwordHash = hashPasswordSync(params.password);
  const code = generateReferralCode();

  let referredBy: number | null = null;
  if (params.referralCode !== undefined) {
    const [referrer] = await db`SELECT id FROM users WHERE referral_code = ${params.referralCode}` as Array<{ id: number }>;
    if (referrer !== undefined) {
      referredBy = referrer.id;
    }
  }

  const [inserted] = await db`
    INSERT INTO users (email, name, password_hash, phone, role, referral_code, referred_by)
    VALUES (${params.email}, ${params.name}, ${passwordHash}, ${params.phone ?? null}, ${params.role ?? "customer"}, ${code}, ${referredBy})
    RETURNING id
  `;

  const userId = inserted.id;

  // Award referral points if referred
  if (referredBy !== null) {
    await db`UPDATE users SET loyalty_points = loyalty_points + 100 WHERE id = ${referredBy}`;
    await db`
      INSERT INTO loyalty_transactions (user_id, points, type, description)
      VALUES (${referredBy}, 100, 'referral', 'Referral bonus for new user signup')
    `;
    await db`UPDATE users SET loyalty_points = loyalty_points + 100 WHERE id = ${userId}`;
    await db`
      INSERT INTO loyalty_transactions (user_id, points, type, description)
      VALUES (${userId}, 100, 'referral', 'Welcome referral bonus')
    `;
  }

  const tokenPayload: JwtPayload = {
    userId,
    role: (params.role ?? "customer") as UserRole,
    
  };

  const token = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken({
    userId,
    type: "refresh",
  });

  const [user] = await db`
    SELECT id, email, name, phone, role, loyalty_points, marketing_opt_in, birthday, referral_code, created_at
    FROM users WHERE id = ${userId}
  ` as Array<Record<string, unknown>>;

  return { token, refreshToken, user };
}

export async function loginUser(email: string, password: string): Promise<{
  readonly token: string;
  readonly refreshToken: string;
  readonly user: Record<string, unknown>;
}> {
  const db = getDb();

  const [user] = await db`
    SELECT id, email, name, phone, role, password_hash, loyalty_points, marketing_opt_in, birthday, referral_code, is_active, created_at
    FROM users WHERE email = ${email} AND is_active = TRUE
  ` as Array<Record<string, unknown>> | undefined[];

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

  if ((user["is_active"] as boolean) === false) {
    throw new UnauthorizedError("Account has been deactivated");
  }

  const userId = user["id"] as number;
  const role = user["role"] as UserRole;

  const tokenPayload: JwtPayload = { userId, role };
  const token = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken({ userId, type: "refresh" });

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password_hash: _, ...safeUser } = user;

  return { token, refreshToken, user: safeUser };
}

export async function refreshAccessToken(
  refreshTokenStr: string,
): Promise<{ readonly token: string }> {
  const payload = verifyRefreshToken(refreshTokenStr);

  const db = getDb();
  const [user] = await db`
    SELECT id, role FROM users WHERE id = ${payload.userId}
  ` as Array<{ id: number; role: UserRole }> | undefined[];

  if (user === undefined) {
    throw new UnauthorizedError("User not found");
  }

  const tokenPayload: JwtPayload = {
    userId: user.id,
    role: user.role,
    
  };

  const token = signAccessToken(tokenPayload);
  return { token };
}

export async function getCurrentUser(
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

  return user;
}

export async function changePassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const db = getDb();
  const [user] = await db`
    SELECT password_hash FROM users WHERE id = ${userId}
  ` as Array<{ password_hash: string }> | undefined[];

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  const valid = comparePasswordSync(currentPassword, user.password_hash);
  if (!valid) {
    throw new UnauthorizedError("Current password is incorrect");
  }

  const newHash = hashPasswordSync(newPassword);
  await db`UPDATE users SET password_hash = ${newHash} WHERE id = ${userId}`;
}

export async function findOrCreateGoogleUser(params: {
  readonly email: string;
  readonly name: string;
}): Promise<{
  readonly token: string;
  readonly refreshToken: string;
  readonly user: Record<string, unknown>;
}> {
  const db = getDb();
  const [existing] = await db`
    SELECT id, email, name, phone, role, loyalty_points, marketing_opt_in, birthday, referral_code, created_at
    FROM users WHERE email = ${params.email}
  ` as Array<Record<string, unknown>> | undefined[];

  if (existing !== undefined) {
    const userId = existing["id"] as number;
    const role = existing["role"] as UserRole;

    const tokenPayload: JwtPayload = { userId, role };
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
