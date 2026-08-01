import { Router, raw } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import * as stripeService from "../services/stripe.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

function asyncHandler(
  fn: (req: Request, res: Response) => void,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      fn(req, res);
    } catch (err) {
      next(err);
    }
  };
}

function asyncHandlerPromise(
  fn: (req: Request, res: Response) => Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    fn(req, res).catch(next);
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
  asyncHandlerPromise(async (req, res) => {
    const body = req.body as { orderId: number; amount: number };
    const result = await stripeService.createPaymentIntent({
      orderId: body.orderId,
      amount: body.amount,
    });
    res.json({ success: true, data: result });
  }),
);

// Stripe webhook (raw body parser needed)
router.post(
  "/webhook",
  raw({ type: "application/json" }),
  // no-excuse-ok: catch — webhook handler boundary
  asyncHandlerPromise(async (req, res) => {
    const signature = req.headers["stripe-signature"] as string;
    const payload = req.body as Buffer;

    try {
      const result = stripeService.handleWebhook(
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

export { router as stripeRoutes };
