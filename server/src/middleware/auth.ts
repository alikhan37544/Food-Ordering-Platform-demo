import type { Request, Response, NextFunction } from "express";
import { verifyAccessToken } from "../utils/jwt.js";
import { UnauthorizedError } from "../utils/AppError.js";
import type { UserRole } from "@food-ordering/shared";

// Augment Express Request
declare global {
  namespace Express {
    interface Request {
      user?: {
        readonly userId: number;
        readonly role: UserRole;
        readonly businessId: number | null;
      };
    }
  }
}

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (authHeader === undefined || !authHeader.startsWith("Bearer ")) {
    throw new UnauthorizedError("Missing or invalid Authorization header");
  }

  const token = authHeader.slice(7);
  const payload = verifyAccessToken(token);

  req.user = {
    userId: payload.userId,
    role: payload.role,
    businessId: payload.businessId ?? null,
  };

  next();
}

/**
 * Optional auth — attaches user if token present, but does not throw if missing.
 * Used for routes that work both for authenticated and guest users.
 */
export function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  const authHeader = req.headers.authorization;
  if (authHeader === undefined || !authHeader.startsWith("Bearer ")) {
    next();
    return;
  }

  try {
    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);
    req.user = {
      userId: payload.userId,
      role: payload.role,
      businessId: payload.businessId ?? null,
    };
  } catch {
    // Token invalid — proceed without user
  }

  next();
}
