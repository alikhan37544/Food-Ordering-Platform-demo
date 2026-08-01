import { Router } from "express";
import { z } from "zod";
import { authenticate, optionalAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as authService from "../services/auth.service.js";

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(6),
  phone: z.string().optional(),
  referralCode: z.string().optional(),
  role: z.enum(["customer", "merchant", "superadmin"]).optional(),
  businessId: z.number().int().positive().optional(),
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
  fn: (req: import("express").Request, res: import("express").Response) => void,
) {
  return (
    req: import("express").Request,
    res: import("express").Response,
    next: import("express").NextFunction,
  ): void => {
    try {
      fn(req, res);
    } catch (err) {
      next(err);
    }
  };
}

router.post(
  "/register",
  validate(registerSchema),
  asyncHandler((req, res) => {
    const result = authService.registerUser(req.body as {
      email: string;
      name: string;
      password: string;
      phone?: string;
      referralCode?: string;
      role?: "customer" | "merchant" | "superadmin";
      businessId?: number;
    });
    auditLog(req, {
      action: "user.register",
      entityType: "user",
      entityId: (result.user as Record<string, unknown>)["id"] as number,
    });
    res.status(201).json({ success: true, data: result });
  }),
);

router.post(
  "/login",
  validate(loginSchema),
  asyncHandler((req, res) => {
    const body = req.body as { email: string; password: string };
    const result = authService.loginUser(body.email, body.password);
    auditLog(req, {
      action: "user.login",
      entityType: "user",
      entityId: (result.user as Record<string, unknown>)["id"] as number,
    });
    res.json({ success: true, data: result });
  }),
);

router.post(
  "/refresh",
  validate(refreshSchema),
  asyncHandler((req, res) => {
    const body = req.body as { refreshToken: string };
    const result = authService.refreshAccessToken(body.refreshToken);
    res.json({ success: true, data: result });
  }),
);

router.post(
  "/guest",
  asyncHandler((_req, res) => {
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
  asyncHandler((req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const user = authService.getCurrentUser(req.user.userId);
    res.json({ success: true, data: user });
  }),
);

router.post(
  "/google",
  validate(googleSchema),
  asyncHandler((req, res) => {
    const body = req.body as { email: string; name: string };
    const result = authService.findOrCreateGoogleUser(body);
    res.json({ success: true, data: result });
  }),
);

router.post(
  "/apple",
  validate(googleSchema),
  asyncHandler((req, res) => {
    const body = req.body as { email: string; name: string };
    const result = authService.findOrCreateGoogleUser(body);
    res.json({ success: true, data: result });
  }),
);

router.post(
  "/change-password",
  authenticate,
  validate(changePasswordSchema),
  asyncHandler((req, res) => {
    if (req.user === undefined) {
      res.status(401).json({ success: false, error: "UNAUTHORIZED" });
      return;
    }
    const body = req.body as {
      currentPassword: string;
      newPassword: string;
    };
    authService.changePassword(
      req.user.userId,
      body.currentPassword,
      body.newPassword,
    );
    res.json({ success: true, message: "Password changed successfully" });
  }),
);

export { router as authRoutes };
