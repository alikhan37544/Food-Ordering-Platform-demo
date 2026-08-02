import { getDb } from "../db/connection.js";
import {
  NotFoundError,
  ValidationError,
} from "../utils/AppError.js";
import type { Order, OrderItem, OrderStatus, OrderType } from "@food-ordering/shared";

export type { OrderType, OrderStatus };

export interface PlaceOrderItem {
  readonly productId: number;
  readonly variantId?: number;
  readonly quantity: number;
  readonly extras?: readonly { readonly extraId: number }[];
  readonly specialInstructions?: string;
}

interface PlaceOrderParams {
  readonly user_id?: number;
  readonly guest_email?: string;
  readonly guest_name?: string;
  readonly order_type: OrderType;
  readonly scheduled_time?: string;
  readonly items: readonly PlaceOrderItem[];
  readonly delivery_address?: string;
  readonly notes?: string;
  readonly promo_code?: string;
}

const VALID_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  pending: ["accepted", "cancelled"],
  accepted: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered", "cancelled"],
  delivered: ["completed"],
  completed: ["refunded"],
  cancelled: [],
  refunded: [],
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SqlClient = any; // postgres.js TransactionSql | Sql

async function buildOrderView(
  db: SqlClient,
  orderId: number,
): Promise<Record<string, unknown>> {
  const [order] = (await db`
    SELECT * FROM orders WHERE id = ${orderId}
  `) as Array<Record<string, unknown>> | undefined[];

  if (order === undefined) {
    throw new NotFoundError("Order not found");
  }

  const items = (await db`
    SELECT * FROM order_items WHERE order_id = ${orderId}
  `) as readonly Record<string, unknown>[];

  const itemsWithExtras = [];
  for (const item of items) {
    const extras = await db`
      SELECT * FROM order_item_extras WHERE order_item_id = ${item["id"] as number}
    `;
    itemsWithExtras.push({ ...item, extras });
  }

  return { ...order, items: itemsWithExtras };
}

async function getOrderById(
  orderId: number,
): Promise<Record<string, unknown>> {
  return buildOrderView(getDb(), orderId);
}

export async function placeOrder(
  params: PlaceOrderParams,
): Promise<Record<string, unknown>> {
  const db = getDb();

  if (params.items.length === 0) {
    throw new ValidationError("Order must contain at least one item");
  }

  return db.begin(async (tx) => {
    let subtotal = 0;

    // Process each item — look up products, variants, extras
    const resolvedItems: Array<{
      productId: number;
      variantId: number | null;
      productName: string;
      variantName: string | null;
      quantity: number;
      unitPrice: number;
      specialInstructions: string | null;
      nutritionalInfo: Record<string, unknown> | null;
      extras: readonly {
        extraId: number;
        name: string;
        price: number;
      }[];
    }> = [];

    for (const item of params.items) {
      const [product] = await tx`
        SELECT * FROM products WHERE id = ${item.productId} AND is_available = TRUE
      ` as Array<Record<string, unknown>> | undefined[];

      if (product === undefined) {
        throw new NotFoundError(
          `Product ${item.productId} not found or unavailable`,
        );
      }

      let unitPrice = 0;
      let variantName: string | null = null;

      if (item.variantId !== undefined) {
        const [variant] = await tx`
          SELECT * FROM product_variants WHERE id = ${item.variantId} AND product_id = ${item.productId}
        ` as Array<Record<string, unknown>> | undefined[];

        if (variant === undefined) {
          throw new NotFoundError(
            `Variant ${item.variantId} not found`,
          );
        }

        unitPrice = variant["price"] as number;
        variantName = variant["name"] as string;
      } else {
        // Fallback to cheapest available variant when no variantId specified
        const [fallbackVariant] = await tx`
          SELECT price, name FROM product_variants
          WHERE product_id = ${item.productId} AND is_available = TRUE
          ORDER BY price ASC LIMIT 1
        ` as Array<Record<string, unknown>> | undefined[];

        if (fallbackVariant !== undefined) {
          unitPrice = fallbackVariant["price"] as number;
          variantName = fallbackVariant["name"] as string;
        }
      }

      // Process extras
      const extras: Array<{
        extraId: number;
        name: string;
        price: number;
      }> = [];

      if (item.extras !== undefined) {
        for (const extra of item.extras) {
          const [extraRow] = await tx`
            SELECT * FROM product_extras WHERE id = ${extra.extraId} AND product_id = ${item.productId}
          ` as Array<Record<string, unknown>> | undefined[];

          if (extraRow === undefined) {
            throw new NotFoundError(
              `Extra ${extra.extraId} not found`,
            );
          }

          const extraPrice = extraRow["price"] as number;
          unitPrice += extraPrice;
          extras.push({
            extraId: extra.extraId,
            name: extraRow["name"] as string,
            price: extraPrice,
          });
        }
      }

      subtotal += unitPrice * item.quantity;

      resolvedItems.push({
        productId: item.productId,
        variantId: item.variantId ?? null,
        productName: product["name"] as string,
        variantName,
        quantity: item.quantity,
        unitPrice,
        specialInstructions: item.specialInstructions ?? null,
        nutritionalInfo: (product["nutritional_info"] as Record<string, unknown>) ?? null,
        extras,
      });
    }

    // Delivery fee — single business, no free_delivery_threshold from DB
    // Default: free delivery for subtotal >= 25, otherwise 3.50 GBP
    const deliveryFee = params.order_type === "delivery"
      ? subtotal >= 25 ? 0 : 3.50
      : 0;

    // Apply promo code
    let discount = 0;
    let promoCode: string | null = params.promo_code ?? null;

    if (promoCode !== null && promoCode.length > 0) {
      const [promo] = await tx`
        SELECT * FROM promo_codes
        WHERE code = ${promoCode.toUpperCase()} AND is_active = TRUE
      ` as Array<Record<string, unknown>> | undefined[];

      if (promo === undefined) {
        throw new ValidationError("Invalid or expired promo code");
      }

      // Check expiry
      if (promo["expires_at"] !== null) {
        const expiresAt = new Date(promo["expires_at"] as string);
        if (expiresAt < new Date()) {
          throw new ValidationError("Promo code has expired");
        }
      }

      // Check start date
      if (promo["starts_at"] !== null) {
        const startsAt = new Date(promo["starts_at"] as string);
        if (startsAt > new Date()) {
          throw new ValidationError("Promo code not yet active");
        }
      }

      // Check max uses
      const maxUses = promo["max_uses"] as number | null;
      const currentUses = promo["current_uses"] as number;
      if (maxUses !== null && currentUses >= maxUses) {
        throw new ValidationError("Promo code usage limit reached");
      }

      // Check min order
      const minOrder = promo["min_order_amount"] as number;
      if (subtotal < minOrder) {
        throw new ValidationError(
          `Minimum order amount of £${minOrder.toFixed(2)} not met`,
        );
      }

      // Check first order only
      if ((promo["is_first_order_only"] as boolean) === true && params.user_id !== undefined) {
        const [prev] = await tx`
          SELECT COUNT(*) as count FROM orders WHERE user_id = ${params.user_id} AND status != 'cancelled'
        ` as Array<{ count: string }>;
        if (parseInt(prev.count, 10) > 0) {
          throw new ValidationError(
            "Promo code is for first orders only",
          );
        }
      }

      // Calculate discount
      const discountType = promo["discount_type"] as string;
      const discountValue = promo["discount_value"] as number;

      if (discountType === "percentage") {
        discount = subtotal * (discountValue / 100);
      } else {
        discount = discountValue;
      }

      // Increment usage
      await tx`
        UPDATE promo_codes SET current_uses = current_uses + 1 WHERE id = ${promo["id"]}
      `;
    }

    // Tax — default 20% VAT (GBP)
    const taxRate = 20;
    const tax = (subtotal - discount + deliveryFee) * (taxRate / 100);

    // Total
    const total = subtotal - discount + deliveryFee + tax;

    // Create order
    const [orderResult] = await tx`
      INSERT INTO orders (
        user_id, guest_email, guest_name, order_type, scheduled_time, status,
        subtotal, delivery_fee, tax, discount, total, currency, delivery_address, notes, promo_code
      )
      VALUES (
        ${params.user_id ?? null},
        ${params.guest_email ?? null},
        ${params.guest_name ?? null},
        ${params.order_type},
        ${params.scheduled_time ?? null},
        'pending',
        ${subtotal},
        ${deliveryFee},
        ${tax},
        ${discount},
        ${total},
        'GBP',
        ${params.delivery_address ?? null},
        ${params.notes ?? null},
        ${promoCode}
      )
      RETURNING id
    `;

    const orderId = orderResult.id;

    // Record initial 'pending' status in history
    await tx`
      INSERT INTO order_status_history (order_id, status) VALUES (${orderId}, 'pending')
    `;

    // Create order items with nutrition snapshot
    for (const item of resolvedItems) {
      const [itemResult] = await tx`
        INSERT INTO order_items (
          order_id, product_id, product_variant_id, product_name, variant_name,
          quantity, unit_price, special_instructions, nutrition_snapshot
        )
        VALUES (
          ${orderId},
          ${item.productId},
          ${item.variantId},
          ${item.productName},
          ${item.variantName},
          ${item.quantity},
          ${item.unitPrice},
          ${item.specialInstructions},
          ${tx.json(item.nutritionalInfo ?? {})}
        )
        RETURNING id
      `;

      const orderItemId = itemResult.id;

      // Create order item extras
      for (const extra of item.extras) {
        await tx`
          INSERT INTO order_item_extras (order_item_id, product_extra_id, name, price)
          VALUES (${orderItemId}, ${extra.extraId}, ${extra.name}, ${extra.price})
        `;
      }
    }

    // Create notification for logged-in users
    if (params.user_id !== undefined) {
      await tx`
        INSERT INTO notifications (user_id, title, body, type, order_id)
        VALUES (
          ${params.user_id},
          'Order Received',
          ${`Your order #${orderId} has been received and is pending confirmation.`},
          'order_received',
          ${orderId}
        )
      `;
    }

    // Return complete order from within the transaction
    return buildOrderView(tx, orderId);
  });
}

export async function getOrder(
  orderId: number,
): Promise<Record<string, unknown>> {
  return getOrderById(orderId);
}

export async function listOrders(params: {
  readonly status?: string;
  readonly userId?: number;
  readonly page?: number;
  readonly limit?: number;
}): Promise<{
  readonly data: readonly Record<string, unknown>[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
}> {
  const db = getDb();
  const page = params.page ?? 1;
  const limit = params.limit ?? 20;
  const offset = (page - 1) * limit;

  const whereConditions: Array<
    [template: ReturnType<typeof db>, values: readonly unknown[]]
  > = [];
  whereConditions.push([db`1=1`, []]);

  if (params.status !== undefined) {
    whereConditions.push([db`AND status = ${params.status}`, []]);
  }

  if (params.userId !== undefined) {
    whereConditions.push([db`AND user_id = ${params.userId}`, []]);
  }

  let countQuery = db`SELECT COUNT(*) as total FROM orders WHERE `;
  let first = true;
  for (const [template] of whereConditions) {
    if (first) {
      countQuery = db`${countQuery} ${template}`;
      first = false;
    } else {
      countQuery = db`${countQuery} ${template}`;
    }
  }
  const [countRow] = (await countQuery) as Array<{ total: string }>;
  const total = parseInt(countRow.total, 10);

  let query = db`SELECT * FROM orders WHERE `;

  first = true;
  for (const [template] of whereConditions) {
    if (first) {
      query = db`${query} ${template}`;
      first = false;
    } else {
      query = db`${query} ${template}`;
    }
  }

  query = db`${query} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${offset}`;

  const orders = (await query) as readonly Record<string, unknown>[];

  if (orders.length === 0) return [];

  // Batch-fetch items for all returned orders
  const orderIds = orders.map((o) => o["id"] as number);
  const allItems = (await db`
    SELECT * FROM order_items WHERE order_id = ANY(${orderIds})
  `) as readonly Record<string, unknown>[];

  const itemsByOrder = new Map<number, Record<string, unknown>[]>();
  for (const item of allItems) {
    const oid = item["order_id"] as number;
    if (!itemsByOrder.has(oid)) itemsByOrder.set(oid, []);
    itemsByOrder.get(oid)!.push(item);
  }

  const result = orders.map((order) => ({
    ...order,
    items: itemsByOrder.get(order["id"] as number) ?? [],
  }));

  return {
    data: result,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function updateOrderStatus(
  orderId: number,
  newStatus: OrderStatus,
): Promise<Record<string, unknown>> {
  const db = getDb();

  const [order] = await db`
    SELECT * FROM orders WHERE id = ${orderId}
  ` as Array<Record<string, unknown>> | undefined[];

  if (order === undefined) {
    throw new NotFoundError("Order not found");
  }

  const currentStatus = order["status"] as OrderStatus;
  const allowed = VALID_TRANSITIONS[currentStatus];

  if (allowed === undefined || allowed.length === 0) {
    throw new ValidationError(
      `Cannot transition from ${currentStatus}`,
    );
  }

  if (!allowed.includes(newStatus)) {
    throw new ValidationError(
      `Invalid transition: ${currentStatus} → ${newStatus}. Allowed: ${allowed.join(", ")}`,
    );
  }

  const updatedOrder = await db.begin(async (tx) => {
    await tx`
      UPDATE orders SET status = ${newStatus}, updated_at = NOW() WHERE id = ${orderId}
    `;

    // Record status change in history
    await tx`
      INSERT INTO order_status_history (order_id, status) VALUES (${orderId}, ${newStatus})
    `;

    // Decrement stock on acceptance
    if (newStatus === "accepted") {
      const items = await tx`
        SELECT product_id, quantity FROM order_items WHERE order_id = ${orderId}
      ` as readonly { product_id: number; quantity: number }[];

      for (const item of items) {
        await tx`
          UPDATE products SET stock_count = GREATEST(0, stock_count - ${item.quantity}) WHERE id = ${item.product_id}
        `;
      }
    }

    // Award loyalty points on completion
    if (newStatus === "completed") {
      const userId = order["user_id"] as number | null;
      const total = order["total"] as number;
      const pointsEarned = Math.floor(total);

      if (userId !== null && pointsEarned > 0) {
        await tx`
          UPDATE users SET loyalty_points = loyalty_points + ${pointsEarned} WHERE id = ${userId}
        `;

        await tx`
          INSERT INTO loyalty_transactions (user_id, points, type, order_id, description)
          VALUES (${userId}, ${pointsEarned}, 'earn', ${orderId}, ${`Earned ${pointsEarned} points from order #${orderId}`})
        `;
      }
    }

    // Create notification for user
    const userId = order["user_id"] as number | null;
    if (userId !== null) {
      const notificationTypeMap: Record<string, string> = {
        accepted: "order_accepted",
        preparing: "order_preparing",
        ready: "order_ready",
        out_for_delivery: "order_out_for_delivery",
        delivered: "order_delivered",
        cancelled: "order_cancelled",
        completed: "order_delivered",
      };

      const notifType =
        notificationTypeMap[newStatus] ?? "system";

      const titleMap: Record<string, string> = {
        accepted: "Order Accepted",
        preparing: "Order Being Prepared",
        ready: "Order Ready",
        out_for_delivery: "Order Out for Delivery",
        delivered: "Order Delivered",
        cancelled: "Order Cancelled",
        completed: "Order Completed",
      };

      const title = titleMap[newStatus] ?? "Order Update";
      const body = `Your order #${orderId} is now ${newStatus.replace(/_/g, " ")}.`;

      await tx`
        INSERT INTO notifications (user_id, title, body, type, order_id)
        VALUES (${userId}, ${title}, ${body}, ${notifType}, ${orderId})
      `;
    }

    return buildOrderView(tx, orderId);
  });

  return updatedOrder;
}

export async function getOrderTracking(
  orderId: number,
): Promise<Record<string, unknown>> {
  const db = getDb();
  const order = await buildOrderView(db, orderId);

  const statusFlow: readonly string[] = [
    "pending",
    "accepted",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
    "completed",
  ];

  const history = (await db`
    SELECT status, created_at FROM order_status_history
    WHERE order_id = ${orderId}
    ORDER BY created_at, id
  `) as readonly { status: string; created_at: string }[];

  const timestamps: Record<string, string> = {};
  for (const h of history) {
    timestamps[h.status] = h.created_at;
  }

  const currentStatus = order["status"] as string;
  const terminalStatuses = new Set(["cancelled", "refunded"]);
  const isTerminal = terminalStatuses.has(currentStatus);

  let completedThroughIdx: number;
  if (isTerminal) {
    let lastFlowStatus: string | null = null;
    for (let i = history.length - 1; i >= 0; i--) {
      const hs = history[i];
      if (
        hs !== undefined &&
        hs.status !== currentStatus &&
        statusFlow.includes(hs.status)
      ) {
        lastFlowStatus = hs.status;
        break;
      }
    }
    completedThroughIdx =
      lastFlowStatus !== null ? statusFlow.indexOf(lastFlowStatus) : -1;
  } else {
    completedThroughIdx = statusFlow.indexOf(currentStatus);
    if (completedThroughIdx === -1) {
      completedThroughIdx = -1;
    }
  }

  const timeline: Array<{
    readonly status: string;
    readonly label: string;
    readonly completed: boolean;
  }> = [];

  for (let i = 0; i < statusFlow.length; i++) {
    const status = statusFlow[i];
    if (status === undefined) continue;
    timeline.push({
      status,
      label: status.replace(/_/g, " "),
      completed: completedThroughIdx >= i,
    });
  }

  return { ...order, timeline, timestamps };
}

export async function reorderItems(
  userId: number,
  orderId: number,
): Promise<Record<string, unknown>> {
  const db = getDb();

  const [original] = await db`
    SELECT * FROM orders WHERE id = ${orderId} AND user_id = ${userId}
  ` as Array<Record<string, unknown>> | undefined[];

  if (original === undefined) {
    throw new NotFoundError("Order not found");
  }

  const items = await db`
    SELECT * FROM order_items WHERE order_id = ${orderId}
  ` as readonly Record<string, unknown>[];

  const itemIds = items.map((i) => i["id"] as number);
  const extrasByItemId = new Map<
    number,
    { extraId: number }[]
  >();
  if (itemIds.length > 0) {
    const allExtras = await db`
      SELECT oie.*, oi.id as order_item_id
      FROM order_item_extras oie
      JOIN order_items oi ON oie.order_item_id = oi.id
      WHERE oi.order_id = ${orderId}
    ` as readonly Record<string, unknown>[];

    for (const extra of allExtras) {
      const oiId = extra["order_item_id"] as number;
      if (!extrasByItemId.has(oiId)) extrasByItemId.set(oiId, []);
      extrasByItemId.get(oiId)!.push({
        extraId: extra["product_extra_id"] as number,
      });
    }
  }

  const placeOrderItems: PlaceOrderItem[] = items.map((item) => ({
    productId: item["product_id"] as number,
    variantId: (item["product_variant_id"] ?? undefined) as
      | number
      | undefined,
    quantity: item["quantity"] as number,
    specialInstructions: (item["special_instructions"] ?? undefined) as
      | string
      | undefined,
    extras:
      extrasByItemId.get(item["id"] as number) ??
      undefined,
  }));

  return placeOrder({
    user_id: userId,
    order_type: original["order_type"] as OrderType,
    items: placeOrderItems,
    notes: `Reorder of order #${orderId}`,
  });
}
