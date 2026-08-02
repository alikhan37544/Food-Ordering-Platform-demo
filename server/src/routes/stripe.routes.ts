import { Router, raw } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as stripeService from "../services/stripe.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

function asyncHandler(
  fn: (req: Request, res: Response) => void | Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = fn(req, res);
    if (result instanceof Promise) {
      result.catch(next);
    }
  };
}

const paymentIntentSchema = z.object({
  orderId: z.number().int().positive(),
  amount: z.number().positive(),
});

// Create payment intent
router.post(
  "/create-payment-intent",
  authenticate,
  validate(paymentIntentSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as { orderId: number; amount: number };
    const result = await stripeService.createPaymentIntent({
      orderId: body.orderId,
      amount: body.amount,
    });
    res.json({ success: true, data: result });
  }),
);

// Stripe webhook (raw body parser needed).
// Mounted SEPARATELY in app.ts BEFORE express.json() — raw() must receive the
// unparsed body for signature verification. Served at /api/stripe/webhook.
const webhookRouter = Router();

webhookRouter.post(
  "/",
  raw({ type: "application/json" }),
  asyncHandler(async (req, res) => {
    const signature = req.headers["stripe-signature"] as string;
    const payload = req.body as Buffer;

    try {
      await stripeService.handleWebhook(
        payload.toString(),
        signature,
      );
      res.json({ received: true });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Webhook error";
      res.status(400).json({ error: message });
    }
  }),
);

export {
  router as stripeRoutes,
  webhookRouter as stripeWebhookRoutes,
};
