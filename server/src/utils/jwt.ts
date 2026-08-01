import jwt from "jsonwebtoken";
import { config } from "../config.js";

import type { UserRole } from "@food-ordering/shared";

export interface JwtPayload {
  readonly userId: number;
  readonly role: UserRole;
  readonly businessId: number | null;
}

export interface RefreshPayload {
  readonly userId: number;
  readonly type: "refresh";
}

export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, config.jwtSecret, { expiresIn: "1h" });
}

export function signRefreshToken(
  payload: RefreshPayload,
): string {
  return jwt.sign(payload, config.jwtRefreshSecret, {
    expiresIn: "7d",
  });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, config.jwtSecret) as JwtPayload;
}

export function verifyRefreshToken(token: string): RefreshPayload {
  return jwt.verify(token, config.jwtRefreshSecret) as RefreshPayload;
}

export function decodeToken(token: string): JwtPayload | null {
  const decoded = jwt.decode(token);
  if (decoded === null || typeof decoded === "string") return null;
  return decoded as JwtPayload;
}
