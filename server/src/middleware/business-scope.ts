import type { Request, Response, NextFunction } from "express";
import { ForbiddenError, NotFoundError } from "../utils/AppError.js";
import { getDb } from "../db/connection.js";

/**
 * For merchant-scoped routes, ensures req.user.businessId matches the
 * :businessId route param. Superadmins bypass this check.
 * Merchants can only access their own business resources.
 */
export function enforceBusinessScope(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  if (req.user === undefined) {
    throw new ForbiddenError("Authentication required");
  }

  // Superadmin can access any business
  if (req.user.role === "superadmin") {
    next();
    return;
  }

  const paramBusinessId = req.params["businessId"];
  if (paramBusinessId === undefined) {
    next();
    return;
  }

  const businessId = parseInt(paramBusinessId, 10);

  // Merchant must match their own business
  if (req.user.businessId !== null && req.user.businessId !== businessId) {
    throw new ForbiddenError("You can only access your own business resources");
  }

  // Verify business exists
  const db = getDb();
  const business = db
    .prepare("SELECT id FROM businesses WHERE id = ?")
    .get(businessId) as { id: number } | undefined;

  if (business === undefined) {
    throw new NotFoundError("Business not found");
  }

  next();
}
