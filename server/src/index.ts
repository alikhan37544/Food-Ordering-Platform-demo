import { app } from "./app.js";
import { config } from "./config.js";
import { initDb, closeDb } from "./db/connection.js";

async function main(): Promise<void> {
  try {
    await initDb();
    console.log("Database initialized");
  } catch (err) {
    console.error("Database init failed:", err);
    process.exit(1);
  }
}

// Vercel serverless export
export default app;

// Start server when running directly (not on Vercel)
if (process.env["VERCEL"] !== "1") {
  main().then(() => {
    const server = app.listen(config.port, () => {
      console.log(`Server running on http://localhost:${config.port}`);
    });

    const shutdown = (signal: string) => {
      console.log(`${signal} received — shutting down`);
      server.close(async () => {
        await closeDb();
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  }).catch((err) => {
    console.error("Failed to start:", err);
    process.exit(1);
  });
}
