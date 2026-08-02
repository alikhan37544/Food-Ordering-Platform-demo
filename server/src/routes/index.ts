import { Router } from "express";
import { authRoutes } from "./auth.routes.js";
import { businessRoutes } from "./businesses.routes.js";
import { categoryRoutes } from "./categories.routes.js";
import { productRoutes } from "./products.routes.js";
import { userRoutes } from "./users.routes.js";
import { orderRoutes } from "./orders.routes.js";
import { promoRoutes } from "./promos.routes.js";
import { reviewRoutes } from "./reviews.routes.js";
import { loyaltyRoutes } from "./loyalty.routes.js";
import { notificationRoutes } from "./notifications.routes.js";
import { addressRoutes } from "./addresses.routes.js";
import { stripeRoutes } from "./stripe.routes.js";
import { reportRoutes } from "./reports.routes.js";
import { adminRoutes } from "./admin.routes.js";

const router = Router();

// Auth
router.use("/auth", authRoutes);

// Business (public)
router.use("/business", businessRoutes);

// Admin (superadmin only)
router.use("/admin", adminRoutes);

// User-scoped routes
router.use("/users/me", userRoutes);
router.use("/users/me/addresses", addressRoutes);
router.use("/loyalty", loyaltyRoutes);

// Notifications
router.use("/notifications", notificationRoutes);

// Stripe
router.use("/stripe", stripeRoutes);

// Entity routes (single business — no businessId prefix)
router.use("/categories", categoryRoutes);
router.use("/products", productRoutes);
router.use("/orders", orderRoutes);
router.use("/promos", promoRoutes);
router.use("/reviews", reviewRoutes);
router.use("/reports", reportRoutes);

export { router as apiRoutes };
