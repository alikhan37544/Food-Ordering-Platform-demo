import express from "express";
import cors from "cors";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { apiRoutes } from "./routes/index.js";
import { errorHandler } from "./middleware/error-handler.js";
import { stripeWebhookRoutes } from "./routes/stripe.routes.js";
import { config } from "./config.js";
import { initDb } from "./db/connection.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
// On Vercel, server code lives in dist/server/ and client is at dist/client/dist/
// Locally, server/dist/ needs ../../client/dist to reach <root>/client/dist
const clientDistPath = process.env["VERCEL"] === "1"
  ? join(__dirname, "../client/dist")
  : join(__dirname, "../../client/dist");

const dbReady = process.env["VERCEL"] === "1"
  ? initDb().catch((err) => console.error("DB init failed:", err))
  : Promise.resolve();

const app = express();

if (process.env["VERCEL"] === "1") {
  app.use((_req, _res, next) => {
    dbReady.then(() => next(), () => next());
  });
}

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
  app.use(express.static(clientDistPath));
  app.get("*", (_req, res) => {
    res.sendFile("index.html", { root: clientDistPath });
  });
}

// Error handler (last)
app.use(errorHandler);

export { app };
