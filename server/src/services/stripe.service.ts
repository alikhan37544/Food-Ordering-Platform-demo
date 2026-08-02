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

  const [order] = await db`
    SELECT * FROM orders WHERE id = ${params.orderId}
  ` as Array<Record<string, unknown>> | undefined[];

  if (order === undefined) {
    throw new NotFoundError("Order not found");
  }

  const amountInCents = Math.round(params.amount * 100);

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: "gbp",
    metadata: {
      order_id: String(params.orderId),
    },
  });

  // Attach payment intent to order
  await db`
    UPDATE orders SET payment_intent_id = ${paymentIntent.id} WHERE id = ${params.orderId}
  `;

  if (paymentIntent.client_secret === null) {
    throw new Error(
      "Failed to create payment intent: no client secret returned",
    );
  }

  return { clientSecret: paymentIntent.client_secret };
}

export async function handleWebhook(
  payload: string,
  signature: string,
): Promise<{ readonly received: boolean; readonly type?: string }> {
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
      const parsedId = parseInt(orderId, 10);
      const [order] = await db`
        SELECT * FROM orders WHERE id = ${parsedId}
      ` as Array<Record<string, unknown>> | undefined[];

      if (order !== undefined && order["status"] === "pending") {
        await db`
          UPDATE orders SET status = 'accepted', updated_at = NOW() WHERE id = ${parsedId}
        `;

        const userId = order["user_id"] as number | null;
        if (userId !== null) {
          await db`
            INSERT INTO notifications (user_id, title, body, type, order_id)
            VALUES (${userId}, 'Payment Confirmed', ${`Payment for order #${orderId} confirmed.`}, 'system', ${parsedId})
          `;
        }
      }
    }
  }

  return { received: true, type: event.type };
}
