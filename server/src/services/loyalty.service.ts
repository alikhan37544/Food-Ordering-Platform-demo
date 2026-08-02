import { getDb } from "../db/connection.js";
import { NotFoundError, ValidationError } from "../utils/AppError.js";
import type { LoyaltyTransaction } from "@food-ordering/shared";

export async function getLoyaltyBalance(userId: number): Promise<{
  readonly balance: number;
  readonly transactions: readonly LoyaltyTransaction[];
}> {
  const db = getDb();

  const [user] = await db`
    SELECT loyalty_points FROM users WHERE id = ${userId}
  ` as Array<{ loyalty_points: number }> | undefined[];

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  const transactions = await db`
    SELECT * FROM loyalty_transactions
    WHERE user_id = ${userId}
    ORDER BY created_at DESC
  ` as readonly LoyaltyTransaction[];

  return { balance: user.loyalty_points, transactions };
}

export async function redeemPoints(
  userId: number,
  params: { readonly points: number },
): Promise<{
  readonly redeemed: number;
  readonly balance: number;
  readonly worth: number;
}> {
  const db = getDb();

  const [user] = await db`
    SELECT loyalty_points FROM users WHERE id = ${userId}
  ` as Array<{ loyalty_points: number }> | undefined[];

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  if (params.points <= 0) {
    throw new ValidationError("Points must be positive");
  }

  if (params.points > user.loyalty_points) {
    throw new ValidationError(
      `Insufficient points. You have ${user.loyalty_points} points available.`,
    );
  }

  const newBalance = await db.begin(async (tx) => {
    await tx`
      UPDATE users SET loyalty_points = loyalty_points - ${params.points} WHERE id = ${userId}
    `;

    await tx`
      INSERT INTO loyalty_transactions (user_id, points, type, description)
      VALUES (${userId}, ${-params.points}, 'redeem', ${`Redeemed ${params.points} points`})
    `;

    const [updated] = await tx`
      SELECT loyalty_points FROM users WHERE id = ${userId}
    ` as Array<{ loyalty_points: number }>;

    return updated.loyalty_points;
  });

  // Points are worth £0.01 each (100 pts = £1)
  const worth = params.points / 100;

  return { redeemed: params.points, balance: newBalance, worth };
}

export async function birthdayCheck(
  userId: number,
): Promise<{
  readonly awarded: boolean;
  readonly points?: number;
}> {
  const db = getDb();

  const [user] = await db`
    SELECT id, birthday, loyalty_points FROM users WHERE id = ${userId}
  ` as Array<{ id: number; birthday: string | null; loyalty_points: number }> | undefined[];

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  if (user.birthday === null) {
    return { awarded: false };
  }

  // Check if birthday is today
  const today = new Date();
  const birthday = new Date(user.birthday);

  if (
    birthday.getMonth() !== today.getMonth() ||
    birthday.getDate() !== today.getDate()
  ) {
    return { awarded: false };
  }

  // Check if already awarded this year — use EXTRACT(year from) for PostgreSQL
  const thisYear = today.getFullYear();
  const [existing] = await db`
    SELECT id FROM loyalty_transactions
    WHERE user_id = ${userId} AND type = 'birthday' AND EXTRACT(YEAR FROM created_at) = ${thisYear}
  `;

  if (existing !== undefined) {
    return { awarded: false };
  }

  // Award 50 points
  const POINTS = 50;

  await db.begin(async (tx) => {
    await tx`
      UPDATE users SET loyalty_points = loyalty_points + ${POINTS} WHERE id = ${userId}
    `;

    await tx`
      INSERT INTO loyalty_transactions (user_id, points, type, description)
      VALUES (${userId}, ${POINTS}, 'birthday', ${`Happy Birthday! 50 bonus points awarded.`})
    `;
  });

  return { awarded: true, points: POINTS };
}

export async function awardReferralPoints(
  referralCode: string,
  newUserId: number,
): Promise<void> {
  const db = getDb();

  const [referrer] = await db`
    SELECT id, loyalty_points FROM users WHERE referral_code = ${referralCode}
  ` as Array<{ id: number; loyalty_points: number }> | undefined[];

  if (referrer === undefined) return;

  const POINTS = 100;

  await db.begin(async (tx) => {
    // Award referrer
    await tx`
      UPDATE users SET loyalty_points = loyalty_points + ${POINTS} WHERE id = ${referrer.id}
    `;

    await tx`
      INSERT INTO loyalty_transactions (user_id, points, type, description)
      VALUES (${referrer.id}, ${POINTS}, 'referral', 'Referral bonus')
    `;

    // Award new user
    await tx`
      UPDATE users SET loyalty_points = loyalty_points + ${POINTS} WHERE id = ${newUserId}
    `;

    await tx`
      INSERT INTO loyalty_transactions (user_id, points, type, description)
      VALUES (${newUserId}, ${POINTS}, 'referral', 'Welcome referral bonus')
    `;
  });
}
