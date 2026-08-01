import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env["PORT"] ?? "3001", 10),
  jwtSecret: process.env["JWT_SECRET"] ?? "demo-jwt-secret-change-in-production",
  jwtRefreshSecret:
    process.env["JWT_REFRESH_SECRET"] ?? "demo-refresh-secret",
  dbPath: process.env["DB_PATH"] ?? "./demo.db",
  stripeSecretKey:
    process.env["STRIPE_SECRET_KEY"] ?? "sk_test_demo",
  stripeWebhookSecret:
    process.env["STRIPE_WEBHOOK_SECRET"] ?? "whsec_demo",
} as const;
