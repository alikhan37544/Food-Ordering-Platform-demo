import { getDb } from "../db/connection.js";
import { NotFoundError, ValidationError } from "../utils/AppError.js";
import type { PromoCode, DiscountType } from "@food-ordering/shared";

export async function listPromos(): Promise<readonly PromoCode[]> {
  const db = getDb();
  return await db`
    SELECT * FROM promo_codes ORDER BY created_at DESC
  ` as readonly PromoCode[];
}

export async function createPromo(params: {
  readonly code: string;
  readonly discount_type: DiscountType;
  readonly discount_value: number;
  readonly min_order_amount?: number;
  readonly max_uses?: number;
  readonly is_first_order_only?: boolean;
  readonly starts_at?: string;
  readonly expires_at?: string;
}): Promise<Record<string, unknown>> {
  const db = getDb();

  const code = params.code.toUpperCase();

  const [existing] = await db`
    SELECT id FROM promo_codes WHERE code = ${code}
  `;
  if (existing !== undefined) {
    throw new ValidationError("Promo code already exists");
  }

  const [inserted] = await db`
    INSERT INTO promo_codes (code, discount_type, discount_value, min_order_amount, max_uses, is_first_order_only, starts_at, expires_at)
    VALUES (
      ${code},
      ${params.discount_type},
      ${params.discount_value},
      ${params.min_order_amount ?? 0},
      ${params.max_uses ?? null},
      ${params.is_first_order_only ?? false},
      ${params.starts_at ?? null},
      ${params.expires_at ?? null}
    )
    RETURNING id
  `;

  const [promo] = await db`
    SELECT * FROM promo_codes WHERE id = ${inserted.id}
  ` as Array<Record<string, unknown>>;

  return promo;
}

export async function updatePromo(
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
): Promise<Record<string, unknown>> {
  const db = getDb();

  const [existing] = await db`SELECT id FROM promo_codes WHERE id = ${id}`;
  if (existing === undefined) {
    throw new NotFoundError("Promo code not found");
  }

  let setClause = db``;
  let hasField = false;

  function add(fragment: ReturnType<typeof db>): void {
    setClause = hasField ? db`${setClause}, ${fragment}` : fragment;
    hasField = true;
  }

  if (params.code !== undefined) {
    add(db`code = ${params.code.toUpperCase()}`);
  }
  if (params.discount_type !== undefined) {
    add(db`discount_type = ${params.discount_type}`);
  }
  if (params.discount_value !== undefined) {
    add(db`discount_value = ${params.discount_value}`);
  }
  if (params.min_order_amount !== undefined) {
    add(db`min_order_amount = ${params.min_order_amount}`);
  }
  if (params.max_uses !== undefined) {
    add(db`max_uses = ${params.max_uses}`);
  }
  if (params.is_first_order_only !== undefined) {
    add(db`is_first_order_only = ${params.is_first_order_only}`);
  }
  if (params.starts_at !== undefined) {
    add(db`starts_at = ${params.starts_at}`);
  }
  if (params.expires_at !== undefined) {
    add(db`expires_at = ${params.expires_at}`);
  }
  if (params.is_active !== undefined) {
    add(db`is_active = ${params.is_active}`);
  }

  if (hasField) {
    await db`UPDATE promo_codes SET ${setClause} WHERE id = ${id}`;
  }

  const [promo] = await db`
    SELECT * FROM promo_codes WHERE id = ${id}
  ` as Array<Record<string, unknown>>;

  return promo;
}

export async function deletePromo(id: number): Promise<void> {
  const db = getDb();
  const [updated] = await db`
    UPDATE promo_codes SET is_active = FALSE WHERE id = ${id} RETURNING id
  ` as Array<{ id: number }> | undefined[];

  if (updated === undefined) {
    throw new NotFoundError("Promo code not found");
  }
}

export async function validatePromo(params: {
  readonly code: string;
  readonly subtotal: number;
  readonly userId?: number;
}): Promise<Record<string, unknown>> {
  const db = getDb();

  const [promo] = await db`
    SELECT * FROM promo_codes
    WHERE code = ${params.code.toUpperCase()} AND is_active = TRUE
  ` as Array<Record<string, unknown>> | undefined[];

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
      message: `Minimum order amount of £${minOrder.toFixed(2)} not met`,
    };
  }

  // Check first order only
  if ((promo["is_first_order_only"] as boolean) === true && params.userId !== undefined) {
    const [prev] = await db`
      SELECT COUNT(*) as count FROM orders WHERE user_id = ${params.userId} AND status != 'cancelled'
    ` as Array<{ count: string }>;
    if (parseInt(prev.count, 10) > 0) {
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
    message: `Promo applied: ${discountType === "percentage" ? `${discountValue}%` : `£${discountValue}`} off`,
  };
}

export async function getPromoByCode(
  code: string,
): Promise<Record<string, unknown>> {
  const db = getDb();

  const [promo] = await db`
    SELECT * FROM promo_codes
    WHERE code = ${code.toUpperCase()} AND is_active = TRUE
  ` as Array<Record<string, unknown>> | undefined[];

  if (promo === undefined) {
    throw new NotFoundError("Promo code not found");
  }

  return promo;
}
