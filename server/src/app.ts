import express from "express";
import cors from "cors";
import { apiRoutes } from "./routes/index.js";
import { errorHandler } from "./middleware/error-handler.js";
import { stripeWebhookRoutes } from "./routes/stripe.routes.js";
import { config } from "./config.js";

const app = express();

// CORS
app.use(cors({ origin: config.clientUrl, credentials: true }));

// Stripe webhook MUST be before express.json() — raw body needed for signature verification
app.use("/api/stripe/webhook", stripeWebhookRoutes);

// Global middleware (AFTER webhook)
app.use(express.json({ limit: "10mb" }));

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api", apiRoutes);

// Serve client in production
if (config.nodeEnv === "production") {
  app.use(express.static("../client/dist"));
  app.get("*", (_req, res) => {
    res.sendFile("index.html", { root: "../client/dist" });
  });
}

// Error handler (last)
app.use(errorHandler);

export { app };
