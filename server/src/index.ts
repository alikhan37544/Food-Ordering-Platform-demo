import { app } from "./app.js";
import { config } from "./config.js";
import { initDb, closeDb } from "./db/connection.js";
import { logger } from "./utils/logger.js";

// no-excuse-ok: catch — top-level entry point boundary
function main(): void {
  try {
    // Initialize database and run schema
    initDb();

    const server = app.listen(config.port, () => {
      logger.info(`Server running on port ${config.port}`);
      console.log(`🚀 Server running on http://localhost:${config.port}`);
      console.log(`   Health: http://localhost:${config.port}/api/health`);
    });

    // Graceful shutdown
    const shutdown = (signal: string) => {
      logger.info(`${signal} received — shutting down gracefully`);
      server.close(() => {
        closeDb();
        logger.info("Server shut down complete");
        process.exit(0);
      });

      // Force exit after 10s
      setTimeout(() => {
        logger.error("Forced shutdown after timeout");
        process.exit(1);
      }, 10000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (err) {
    logger.error("Failed to start server", {
      error: err instanceof Error ? err.message : String(err),
    });
    process.exit(1);
  }
}

main();
