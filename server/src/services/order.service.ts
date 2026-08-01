import { getDb } from "../db/connection.js";
import {
  NotFoundError,
  ValidationError,
  ForbiddenError,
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
  readonly business_id: number;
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

export function placeOrder(
  params: PlaceOrderParams,
): Record<string, unknown> {
  const db = getDb();

  // Validate business
  const business = db
    .prepare("SELECT * FROM businesses WHERE id = ? AND is_active = 1")
    .get(params.business_id) as Record<string, unknown> | undefined;
  if (business === undefined) {
    throw new NotFoundError("Business not found or inactive");
  }

  if (
    params.items.length === 0
  ) {
    throw new ValidationError("Order must contain at least one item");
  }

  const place = db.transaction(() => {
    const now = new Date().toISOString();
    let subtotal = 0;

    // Process each item — look up products, variants, extras
    const resolvedItems: Array<{
      readonly productId: number;
      readonly variantId: number | null;
      readonly productName: string;
      readonly variantName: string | null;
      readonly quantity: number;
      readonly unitPrice: number;
      readonly specialInstructions: string | null;
      readonly extras: readonly {
        readonly extraId: number;
        readonly name: string;
        readonly price: number;
      }[];
    }> = [];

    for (const item of params.items) {
      const product = db
        .prepare(
          "SELECT * FROM products WHERE id = ? AND business_id = ? AND is_available = 1",
        )
        .get(item.productId, params.business_id) as
        | Record<string, unknown>
        | undefined;

      if (product === undefined) {
        throw new NotFoundError(
          `Product ${item.productId} not found or unavailable`,
        );
      }

      let unitPrice = 0;
      let variantName: string | null = null;

      if (item.variantId !== undefined) {
        const variant = db
          .prepare(
            "SELECT * FROM product_variants WHERE id = ? AND product_id = ?",
          )
          .get(item.variantId, item.productId) as
          | Record<string, unknown>
          | undefined;

        if (variant === undefined) {
          throw new NotFoundError(
            `Variant ${item.variantId} not found`,
          );
        }

        unitPrice = variant["price"] as number;
        variantName = variant["name"] as string;
      }

      // Process extras
      const extras: Array<{
        readonly extraId: number;
        readonly name: string;
        readonly price: number;
      }> = [];

      if (item.extras !== undefined) {
        for (const extra of item.extras) {
          const extraRow = db
            .prepare(
              "SELECT * FROM product_extras WHERE id = ? AND product_id = ?",
            )
            .get(extra.extraId, item.productId) as
            | Record<string, unknown>
            | undefined;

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
        extras,
      });
    }

    // Delivery fee
    const businessDeliveryFee = business["delivery_fee"] as number;
    const freeThreshold = business["free_delivery_threshold"] as number;
    let deliveryFee = 0;
    if (params.order_type === "delivery") {
      deliveryFee =
        subtotal >= freeThreshold ? 0 : businessDeliveryFee;
    }

    // Apply promo code
    let discount = 0;
    let promoCode: string | null = params.promo_code ?? null;

    if (promoCode !== null && promoCode.length > 0) {
      const promo = db
        .prepare(
          `SELECT * FROM promo_codes
           WHERE code = ? AND business_id = ? AND is_active = 1`,
        )
        .get(promoCode.toUpperCase(), params.business_id) as
        | Record<string, unknown>
        | undefined;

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
          `Minimum order amount of $${minOrder.toFixed(2)} not met`,
        );
      }

      // Check first order only
      if ((promo["is_first_order_only"] as number) === 1 && params.user_id !== undefined) {
        const prevOrders = db
          .prepare(
            "SELECT COUNT(*) as count FROM orders WHERE user_id = ? AND status != 'cancelled'",
          )
          .get(params.user_id) as { count: number };
        if (prevOrders.count > 0) {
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
      db.prepare(
        "UPDATE promo_codes SET current_uses = current_uses + 1 WHERE id = ?",
      ).run(promo["id"]);
    }

    // Tax
    const taxRate = business["tax_rate"] as number;
    const tax = (subtotal - discount + deliveryFee) * (taxRate / 100);

    // Total
    const total = subtotal - discount + deliveryFee + tax;

    // Create order
    const orderResult = db
      .prepare(
        `INSERT INTO orders (business_id, user_id, guest_email, guest_name, order_type, scheduled_time, status,
          subtotal, delivery_fee, tax, discount, total, delivery_address, notes, promo_code)
         VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        params.business_id,
        params.user_id ?? null,
        params.guest_email ?? null,
        params.guest_name ?? null,
        params.order_type,
        params.scheduled_time ?? null,
        subtotal,
        deliveryFee,
        tax,
        discount,
        total,
        params.delivery_address ?? null,
        params.notes ?? null,
        promoCode,
      );

    const orderId = orderResult.lastInsertRowid as number;

    // Create order items
    for (const item of resolvedItems) {
      const itemResult = db
        .prepare(
          `INSERT INTO order_items (order_id, product_id, product_variant_id, product_name, variant_name, quantity, unit_price, special_instructions)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .run(
          orderId,
          item.productId,
          item.variantId,
          item.productName,
          item.variantName,
          item.quantity,
          item.unitPrice,
          item.specialInstructions,
        );

      const orderItemId = itemResult.lastInsertRowid as number;

      // Create order item extras
      for (const extra of item.extras) {
        db.prepare(
          `INSERT INTO order_item_extras (order_item_id, product_extra_id, name, price)
           VALUES (?, ?, ?, ?)`,
        ).run(orderItemId, extra.extraId, extra.name, extra.price);
      }
    }

    // Create notification
    if (params.user_id !== undefined) {
      db.prepare(
        `INSERT INTO notifications (user_id, business_id, title, body, type, order_id)
         VALUES (?, ?, 'Order Received', ?, 'order_received', ?)`,
      ).run(
        params.user_id,
        params.business_id,
        `Your order #${orderId} has been received and is pending confirmation.`,
        orderId,
      );
    }

    // Return complete order
    return getOrderById(orderId);
  });

  return place();
}

function getOrderById(orderId: number): Record<string, unknown> {
  const db = getDb();
  const order = db
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(orderId) as Record<string, unknown> | undefined;

  if (order === undefined) {
    throw new NotFoundError("Order not found");
  }

  const items = db
    .prepare("SELECT * FROM order_items WHERE order_id = ?")
    .all(orderId) as readonly Record<string, unknown>[];

  const itemsWithExtras = items.map((item) => {
    const extras = db
      .prepare(
        "SELECT * FROM order_item_extras WHERE order_item_id = ?",
      )
      .all(item["id"] as number);
    return { ...item, extras };
  });

  return { ...order, items: itemsWithExtras };
}

export function getOrder(
  orderId: number,
): Record<string, unknown> {
  return getOrderById(orderId);
}

export function listOrders(params: {
  readonly businessId: number;
  readonly status?: string;
  readonly userId?: number;
}): readonly Record<string, unknown>[] {
  const db = getDb();

  let query = "SELECT * FROM orders WHERE business_id = ?";
  const queryParams: unknown[] = [params.businessId];

  if (params.status !== undefined) {
    query += " AND status = ?";
    queryParams.push(params.status);
  }

  if (params.userId !== undefined) {
    query += " AND user_id = ?";
    queryParams.push(params.userId);
  }

  query += " ORDER BY created_at DESC";

  return db.prepare(query).all(...queryParams) as readonly Record<string, unknown>[];
}

export function updateOrderStatus(
  orderId: number,
  newStatus: OrderStatus,
): Record<string, unknown> {
  const db = getDb();

  const order = db
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(orderId) as Record<string, unknown> | undefined;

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

  const update = db.transaction(() => {
    const now = new Date().toISOString();
    db.prepare(
      "UPDATE orders SET status = ?, updated_at = ? WHERE id = ?",
    ).run(newStatus, now, orderId);

    // Decrement stock on acceptance
    if (newStatus === "accepted") {
      const items = db
        .prepare("SELECT product_id, quantity FROM order_items WHERE order_id = ?")
        .all(orderId) as readonly { product_id: number; quantity: number }[];

      for (const item of items) {
        db.prepare(
          "UPDATE products SET stock_count = MAX(0, stock_count - ?) WHERE id = ?",
        ).run(item.quantity, item.product_id);
      }
    }

    // Award loyalty points on completion
    if (newStatus === "completed") {
      const userId = order["user_id"] as number | null;
      const businessId = order["business_id"] as number;
      const total = order["total"] as number;
      const pointsEarned = Math.floor(total);

      if (userId !== null && pointsEarned > 0) {
        db.prepare(
          "UPDATE users SET loyalty_points = loyalty_points + ? WHERE id = ?",
        ).run(pointsEarned, userId);

        db.prepare(
          `INSERT INTO loyalty_transactions (user_id, business_id, points, type, order_id, description)
           VALUES (?, ?, ?, 'earn', ?, ?)`,
        ).run(
          userId,
          businessId,
          pointsEarned,
          orderId,
          `Earned ${pointsEarned} points from order #${orderId}`,
        );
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

      db.prepare(
        `INSERT INTO notifications (user_id, business_id, title, body, type, order_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
      ).run(
        userId,
        order["business_id"],
        title,
        body,
        notifType,
        orderId,
      );
    }

    return getOrderById(orderId);
  });

  return update();
}

export function getOrderTracking(
  orderId: number,
): Record<string, unknown> {
  const db = getDb();
  const order = db
    .prepare(
      `SELECT o.id, o.status, o.order_type, o.total, o.created_at, o.updated_at, b.name AS business_name
       FROM orders o JOIN businesses b ON o.business_id = b.id
       WHERE o.id = ?`,
    )
    .get(orderId) as Record<string, unknown> | undefined;

  if (order === undefined) {
    throw new NotFoundError("Order not found");
  }

  const timeline: Array<{ readonly status: string; readonly label: string; readonly completed: boolean }> = [];
  const statusFlow: readonly string[] = [
    "pending",
    "accepted",
    "preparing",
    "ready",
    "out_for_delivery",
    "delivered",
  ];
  const currentIdx = statusFlow.indexOf(order["status"] as string);

  for (let i = 0; i < statusFlow.length; i++) {
    const status = statusFlow[i];
    if (status === undefined) continue;
    timeline.push({
      status,
      label: status.replace(/_/g, " "),
      completed: currentIdx >= i,
    });
  }

  return { ...order, timeline };
}

export function reorderItems(
  userId: number,
  orderId: number,
): Record<string, unknown> {
  const db = getDb();

  const original = db
    .prepare(
      "SELECT * FROM orders WHERE id = ? AND user_id = ?",
    )
    .get(orderId, userId) as Record<string, unknown> | undefined;

  if (original === undefined) {
    throw new NotFoundError("Order not found");
  }

  const items = db
    .prepare("SELECT * FROM order_items WHERE order_id = ?")
    .all(orderId) as readonly Record<string, unknown>[];

  const placeOrderItems: PlaceOrderItem[] = items.map((item) => ({
    productId: item["product_id"] as number,
    variantId: (item["product_variant_id"] ?? undefined) as
      | number
      | undefined,
    quantity: item["quantity"] as number,
    specialInstructions: (item["special_instructions"] ?? undefined) as
      | string
      | undefined,
  }));

  return placeOrder({
    business_id: original["business_id"] as number,
    user_id: userId,
    order_type: original["order_type"] as OrderType,
    items: placeOrderItems,
    notes: `Reorder of order #${orderId}`,
  });
}
