import express from "express";
import cors from "cors";
import { apiRoutes } from "./routes/index.js";
import { errorHandler } from "./middleware/error-handler.js";

const app = express();

// --- Global Middleware ---
app.use(cors());
app.use(express.json());

// --- Health Check ---
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// --- API Routes ---
app.use("/api", apiRoutes);

// --- Global Error Handler (must be last) ---
app.use(errorHandler);

export { app };
