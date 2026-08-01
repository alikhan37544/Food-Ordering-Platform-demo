import Stripe from "stripe";
import { config } from "../config.js";
import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";

const stripe = new Stripe(config.stripeSecretKey, {
  apiVersion: "2024-06-20",
});

export async function createPaymentIntent(params: {
  readonly orderId: number;
  readonly amount: number;
}): Promise<{ readonly clientSecret: string }> {
  const db = getDb();

  const order = db
    .prepare("SELECT * FROM orders WHERE id = ?")
    .get(params.orderId) as Record<string, unknown> | undefined;

  if (order === undefined) {
    throw new NotFoundError("Order not found");
  }

  const amountInCents = Math.round(params.amount * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: "usd",
    metadata: {
      order_id: String(params.orderId),
      business_id: String(order["business_id"] ?? ""),
    },
  });

  // Attach payment intent to order
  db.prepare(
    "UPDATE orders SET payment_intent_id = ? WHERE id = ?",
  ).run(paymentIntent.id, params.orderId);

  if (paymentIntent.client_secret === null) {
    throw new Error(
      "Failed to create payment intent: no client secret returned",
    );
  }

  return { clientSecret: paymentIntent.client_secret };
}

export function handleWebhook(
  payload: string,
  signature: string,
): { readonly received: boolean; readonly type?: string } {
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      config.stripeWebhookSecret,
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unknown error";
    throw new Error(`Webhook signature verification failed: ${message}`);
  }

  const db = getDb();

  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    const orderId = paymentIntent.metadata["order_id"];

    if (orderId !== undefined) {
      // Update order status — payment succeeded means order is confirmed
      const order = db
        .prepare("SELECT * FROM orders WHERE id = ?")
        .get(parseInt(orderId, 10)) as
        | Record<string, unknown>
        | undefined;

      if (order !== undefined && order["status"] === "pending") {
        db.prepare(
          "UPDATE orders SET status = 'accepted', updated_at = datetime('now') WHERE id = ?",
        ).run(parseInt(orderId, 10));

        const userId = order["user_id"] as number | null;
        if (userId !== null) {
          db.prepare(
            `INSERT INTO notifications (user_id, business_id, title, body, type, order_id)
             VALUES (?, ?, 'Payment Confirmed', 'Payment for order #${orderId} confirmed.', 'system', ?)`,
          ).run(userId, order["business_id"], parseInt(orderId, 10));
        }
      }
    }
  }

  return { received: true, type: event.type };
}
