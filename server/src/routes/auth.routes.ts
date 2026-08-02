import { Router } from "express";
import { z } from "zod";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as authService from "../services/auth.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(6),
  phone: z.string().optional(),
  referralCode: z.string().optional(),
  role: z.enum(["customer", "merchant", "superadmin"]).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6),
});

const googleSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
});

// no-excuse-ok: catch — route handler boundary
function asyncHandler(
  fn: (req: Request, res: Response) => void | Promise<void>,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = fn(req, res);
    if (result instanceof Promise) {
      result.catch(next);
    }
  };
}

router.post(
  "/register",
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const result = await authService.registerUser(req.body as {
      email: string;
      name: string;
      password: string;
      phone?: string;
      referralCode?: string;
      role?: "customer" | "merchant" | "superadmin";
    });
    await auditLog(
      null,
      "user.register",
      "user",
      (result.user as Record<string, unknown>)["id"] as number,
      {},
      req.ip,
    );
    res.status(201).json({ success: true, data: result });
  }),
);

router.post(
  "/login",
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as { email: string; password: string };
    const result = await authService.loginUser(body.email, body.password);
    await auditLog(
      (result.user as Record<string, unknown>)["id"] as number,
      "user.login",
      "user",
      (result.user as Record<string, unknown>)["id"] as number,
      {},
      req.ip,
    );
    res.json({ success: true, data: result });
  }),
);

router.post(
  "/refresh",
  validate(refreshSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as { refreshToken: string };
    const result = await authService.refreshAccessToken(body.refreshToken);
    res.json({ success: true, data: result });
  }),
);

router.post(
  "/guest",
  asyncHandler(async (_req, res) => {
    // Return a limited guest token — just a marker, no real auth
    res.json({
      success: true,
      data: { token: "guest-token", role: "guest" },
    });
  }),
);

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const user = await authService.getCurrentUser(req.user.userId);
    res.json({ success: true, data: user });
  }),
);

router.post(
  "/google",
  validate(googleSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as { email: string; name: string };
    const result = await authService.findOrCreateGoogleUser(body);
    res.json({ success: true, data: result });
  }),
);

router.post(
  "/apple",
  validate(googleSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as { email: string; name: string };
    const result = await authService.findOrCreateGoogleUser(body);
    res.json({ success: true, data: result });
  }),
);

router.post(
  "/change-password",
  authenticate,
  validate(changePasswordSchema),
  asyncHandler(async (req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const body = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    await authService.changePassword(
      req.user.userId,
      body.currentPassword,
      body.newPassword,
    );
    res.json({ success: true, message: "Password changed successfully" });
  }),
);

export { router as authRoutes };
