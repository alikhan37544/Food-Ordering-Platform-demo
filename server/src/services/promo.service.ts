import { getDb } from "../db/connection.js";
import { NotFoundError, ValidationError } from "../utils/AppError.js";
import type { PromoCode, DiscountType } from "@food-ordering/shared";

export function listPromos(
  businessId: number,
): readonly PromoCode[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM promo_codes WHERE business_id = ? ORDER BY created_at DESC",
    )
    .all(businessId) as readonly PromoCode[];
}

export function createPromo(params: {
  readonly business_id: number;
  readonly code: string;
  readonly discount_type: DiscountType;
  readonly discount_value: number;
  readonly min_order_amount?: number;
  readonly max_uses?: number;
  readonly is_first_order_only?: boolean;
  readonly starts_at?: string;
  readonly expires_at?: string;
}): Record<string, unknown> {
  const db = getDb();

  const code = params.code.toUpperCase();

  const existing = db
    .prepare(
      "SELECT id FROM promo_codes WHERE code = ? AND business_id = ?",
    )
    .get(code, params.business_id);
  if (existing !== undefined) {
    throw new ValidationError("Promo code already exists");
  }

  const result = db
    .prepare(
      `INSERT INTO promo_codes (business_id, code, discount_type, discount_value, min_order_amount, max_uses, is_first_order_only, starts_at, expires_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      params.business_id,
      code,
      params.discount_type,
      params.discount_value,
      params.min_order_amount ?? 0,
      params.max_uses ?? null,
      params.is_first_order_only ? 1 : 0,
      params.starts_at ?? null,
      params.expires_at ?? null,
    );

  return db
    .prepare("SELECT * FROM promo_codes WHERE id = ?")
    .get(result.lastInsertRowid) as Record<string, unknown>;
}

export function updatePromo(
  id: number,
  params: {
    readonly code?: string;
    readonly discount_type?: DiscountType;
    readonly discount_value?: number;
    readonly min_order_amount?: number;
    readonly max_uses?: number;
    readonly is_first_order_only?: boolean;
    readonly starts_at?: string;
    readonly expires_at?: string;
    readonly is_active?: boolean;
  },
): Record<string, unknown> {
  const db = getDb();

  const existing = db
    .prepare("SELECT * FROM promo_codes WHERE id = ?")
    .get(id);
  if (existing === undefined) {
    throw new NotFoundError("Promo code not found");
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  if (params.code !== undefined) {
    fields.push("code = ?");
    values.push(params.code.toUpperCase());
  }
  if (params.discount_type !== undefined) {
    fields.push("discount_type = ?");
    values.push(params.discount_type);
  }
  if (params.discount_value !== undefined) {
    fields.push("discount_value = ?");
    values.push(params.discount_value);
  }
  if (params.min_order_amount !== undefined) {
    fields.push("min_order_amount = ?");
    values.push(params.min_order_amount);
  }
  if (params.max_uses !== undefined) {
    fields.push("max_uses = ?");
    values.push(params.max_uses);
  }
  if (params.is_first_order_only !== undefined) {
    fields.push("is_first_order_only = ?");
    values.push(params.is_first_order_only ? 1 : 0);
  }
  if (params.starts_at !== undefined) {
    fields.push("starts_at = ?");
    values.push(params.starts_at);
  }
  if (params.expires_at !== undefined) {
    fields.push("expires_at = ?");
    values.push(params.expires_at);
  }
  if (params.is_active !== undefined) {
    fields.push("is_active = ?");
    values.push(params.is_active ? 1 : 0);
  }

  if (fields.length > 0) {
    values.push(id);
    db.prepare(
      `UPDATE promo_codes SET ${fields.join(", ")} WHERE id = ?`,
    ).run(...values);
  }

  return db
    .prepare("SELECT * FROM promo_codes WHERE id = ?")
    .get(id) as Record<string, unknown>;
}

export function deletePromo(id: number): void {
  const db = getDb();
  const result = db
    .prepare("UPDATE promo_codes SET is_active = 0 WHERE id = ?")
    .run(id);

  if (result.changes === 0) {
    throw new NotFoundError("Promo code not found");
  }
}

export function validatePromo(params: {
  readonly code: string;
  readonly subtotal: number;
  readonly businessId: number;
  readonly userId?: number;
}): Record<string, unknown> {
  const db = getDb();

  const promo = db
    .prepare(
      `SELECT * FROM promo_codes
       WHERE code = ? AND business_id = ? AND is_active = 1`,
    )
    .get(params.code.toUpperCase(), params.businessId) as
    | Record<string, unknown>
    | undefined;

  if (promo === undefined) {
    return { valid: false, discount: 0, discountType: null, message: "Invalid promo code" };
  }

  // Check expiry
  if (promo["expires_at"] !== null) {
    if (new Date(promo["expires_at"] as string) < new Date()) {
      return { valid: false, discount: 0, discountType: null, message: "Promo code has expired" };
    }
  }

  // Check start date
  if (promo["starts_at"] !== null) {
    if (new Date(promo["starts_at"] as string) > new Date()) {
      return { valid: false, discount: 0, discountType: null, message: "Promo code not yet active" };
    }
  }

  // Check max uses
  const maxUses = promo["max_uses"] as number | null;
  const currentUses = promo["current_uses"] as number;
  if (maxUses !== null && currentUses >= maxUses) {
    return { valid: false, discount: 0, discountType: null, message: "Promo code usage limit reached" };
  }

  // Check min order
  const minOrder = promo["min_order_amount"] as number;
  if (params.subtotal < minOrder) {
    return {
      valid: false,
      discount: 0,
      discountType: null,
      message: `Minimum order amount of $${minOrder.toFixed(2)} not met`,
    };
  }

  // Check first order only
  if ((promo["is_first_order_only"] as number) === 1 && params.userId !== undefined) {
    const prevOrders = db
      .prepare(
        "SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND status != 'cancelled'",
      )
      .get(params.userId) as { count: number };
    if (prevOrders.count > 0) {
      return {
        valid: false,
        discount: 0,
        discountType: null,
        message: "Promo code is for first orders only",
      };
    }
  }

  // Calculate discount
  const discountType = promo["discount_type"] as string;
  const discountValue = promo["discount_value"] as number;
  let discount = 0;

  if (discountType === "percentage") {
    discount = params.subtotal * (discountValue / 100);
  } else {
    discount = discountValue;
  }

  return {
    valid: true,
    discount,
    discountType,
    message: `Promo applied: ${discountType === "percentage" ? `${discountValue}%` : `$${discountValue}`} off`,
  };
}

export function getPromoByCode(
  code: string,
  businessId: number,
): Record<string, unknown> {
  const db = getDb();

  const promo = db
    .prepare(
      `SELECT * FROM promo_codes
       WHERE code = ? AND business_id = ? AND is_active = 1`,
    )
    .get(code.toUpperCase(), businessId) as
    | Record<string, unknown>
    | undefined;

  if (promo === undefined) {
    throw new NotFoundError("Promo code not found");
  }

  return promo;
}
