import "dotenv/config";

export const config = {
  port: parseInt(process.env["PORT"] ?? "3001", 10),
  nodeEnv: process.env["NODE_ENV"] ?? "development",

  // PostgreSQL (Neon)
  databaseUrl: process.env["DATABASE_URL"] ?? "postgres://postgres:postgres@localhost:5432/burger_republic",

  // JWT
  jwtSecret: process.env["JWT_SECRET"] ?? "demo-jwt-secret-change-in-production",
  jwtRefreshSecret: process.env["JWT_REFRESH_SECRET"] ?? "demo-refresh-secret",

  // Stripe (GBP)
  stripeSecretKey: process.env["STRIPE_SECRET_KEY"] ?? "sk_test_demo",
  stripeWebhookSecret: process.env["STRIPE_WEBHOOK_SECRET"] ?? "whsec_demo",

  // Client
  clientUrl: process.env["CLIENT_URL"] ?? "http://localhost:5173",
} as const;

export type Config = typeof config;
