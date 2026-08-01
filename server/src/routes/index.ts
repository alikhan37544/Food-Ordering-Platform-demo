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

// Businesses (public + admin)
router.use("/businesses", businessRoutes);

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

// Business-scoped routes — mounted with :businessId prefix
router.use("/businesses/:businessId/categories", categoryRoutes);
router.use("/businesses/:businessId/products", productRoutes);
router.use("/businesses/:businessId/orders", orderRoutes);
router.use("/businesses/:businessId/promos", promoRoutes);
router.use("/businesses/:businessId/reviews", reviewRoutes);
router.use("/businesses/:businessId/reports", reportRoutes);

// Business users (special case: requires :businessId but managed via userRoutes internally)
router.use("/businesses/:businessId", userRoutes);

// Reorder route for order routes (needs to be accessible at /orders/...)
router.use("/", orderRoutes);

export { router as apiRoutes };
