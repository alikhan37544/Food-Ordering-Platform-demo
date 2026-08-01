import { getDb } from "../db/connection.js";
import { NotFoundError, ValidationError } from "../utils/AppError.js";
import type { LoyaltyTransaction } from "@food-ordering/shared";

export function getLoyaltyBalance(userId: number): {
  readonly balance: number;
  readonly transactions: readonly LoyaltyTransaction[];
} {
  const db = getDb();

  const user = db
    .prepare("SELECT loyalty_points FROM users WHERE id = ?")
    .get(userId) as { loyalty_points: number } | undefined;

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  const transactions = db
    .prepare(
      `SELECT lt.*, b.name AS business_name
       FROM loyalty_transactions lt
       JOIN businesses b ON lt.business_id = b.id
       WHERE lt.user_id = ?
       ORDER BY lt.created_at DESC`,
    )
    .all(userId) as readonly LoyaltyTransaction[];

  return { balance: user.loyalty_points, transactions };
}

export function redeemPoints(
  userId: number,
  params: { readonly points: number; readonly businessId: number },
): {
  readonly redeemed: number;
  readonly balance: number;
  readonly worth: number;
} {
  const db = getDb();

  const user = db
    .prepare("SELECT loyalty_points FROM users WHERE id = ?")
    .get(userId) as { loyalty_points: number } | undefined;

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

  const redeem = db.transaction(() => {
    db.prepare(
      "UPDATE users SET loyalty_points = loyalty_points - ? WHERE id = ?",
    ).run(params.points, userId);

    db.prepare(
      `INSERT INTO loyalty_transactions (user_id, business_id, points, type, description)
       VALUES (?, ?, ?, 'redeem', ?)`,
    ).run(
      userId,
      params.businessId,
      -params.points,
      `Redeemed ${params.points} points`,
    );

    const updated = db
      .prepare("SELECT loyalty_points FROM users WHERE id = ?")
      .get(userId) as { loyalty_points: number };

    return updated.loyalty_points;
  });

  const newBalance = redeem();

  // Points are worth $0.01 each (100 pts = $1)
  const worth = params.points / 100;

  return { redeemed: params.points, balance: newBalance, worth };
}

export function birthdayCheck(
  userId: number,
): {
  readonly awarded: boolean;
  readonly points?: number;
} {
  const db = getDb();

  const user = db
    .prepare(
      "SELECT id, birthday, loyalty_points FROM users WHERE id = ?",
    )
    .get(userId) as
    | { id: number; birthday: string | null; loyalty_points: number }
    | undefined;

  if (user === undefined) {
    throw new NotFoundError("User not found");
  }

  if (user.birthday === null) {
    return { awarded: false };
  }

  // Check if birthday is today/this month
  const today = new Date();
  const birthday = new Date(user.birthday);

  if (
    birthday.getMonth() !== today.getMonth() ||
    birthday.getDate() !== today.getDate()
  ) {
    return { awarded: false };
  }

  // Check if already awarded this year
  const thisYear = today.getFullYear();
  const existing = db
    .prepare(
      `SELECT id FROM loyalty_transactions
       WHERE user_id = ? AND type = 'birthday' AND strftime('%Y', created_at) = ?`,
    )
    .get(userId, String(thisYear));

  if (existing !== undefined) {
    return { awarded: false };
  }

  // Award 50 points
  const POINTS = 50;
  const businessId = 1; // platform-wide

  db.transaction(() => {
    db.prepare(
      "UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?",
    ).run(POINTS, userId);

    db.prepare(
      `INSERT INTO loyalty_transactions (user_id, business_id, points, type, description)
       VALUES (?, ?, ?, 'birthday', ?)`,
    ).run(
      userId,
      businessId,
      POINTS,
      `Happy Birthday! 50 bonus points awarded.`,
    );
  })();

  return { awarded: true, points: POINTS };
}

export function awardReferralPoints(
  referralCode: string,
  newUserId: number,
): void {
  const db = getDb();

  const referrer = db
    .prepare("SELECT id, loyalty_points FROM users WHERE referral_code = ?")
    .get(referralCode) as
    | { id: number; loyalty_points: number }
    | undefined;

  if (referrer === undefined) return;

  const POINTS = 100;
  const businessId = 1;

  db.transaction(() => {
    // Award referrer
    db.prepare(
      "UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?",
    ).run(POINTS, referrer.id);

    db.prepare(
      `INSERT INTO loyalty_transactions (user_id, business_id, points, type, description)
       VALUES (?, ?, ?, 'referral', ?)`,
    ).run(referrer.id, businessId, POINTS, "Referral bonus");

    // Award new user
    db.prepare(
      "UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?",
    ).run(POINTS, newUserId);

    db.prepare(
      `INSERT INTO loyalty_transactions (user_id, business_id, points, type, description)
       VALUES (?, ?, ?, 'referral', ?)`,
    ).run(newUserId, businessId, POINTS, "Welcome referral bonus");
  })();
}
