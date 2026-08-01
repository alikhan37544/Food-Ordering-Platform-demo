import type { Request, Response, NextFunction } from "express";
import type { UserRole } from "@food-ordering/shared";
import { ForbiddenError } from "../utils/AppError.js";

export function requireRole(...roles: readonly UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (req.user === undefined) {
      throw new ForbiddenError("Authentication required");
    }

    if (!roles.includes(req.user.role)) {
      throw new ForbiddenError(
        `Requires one of roles: ${roles.join(", ")}`,
      );
    }

    next();
  };
}
