import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as addressService from "../services/address.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

function asyncHandler(
  fn: (req: Request, res: Response) => void,
) {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      fn(req, res);
    } catch (err) {
      next(err);
    }
  };
}

const createAddressSchema = z.object({
  label: z.string().min(1),
  address_line: z.string().min(1),
  city: z.string().min(1),
  postcode: z.string().min(1),
  lat: z.number().optional(),
  lng: z.number().optional(),
  is_default: z.boolean().optional(),
});

const updateAddressSchema = z.object({
  label: z.string().min(1).optional(),
  address_line: z.string().min(1).optional(),
  city: z.string().min(1).optional(),
  postcode: z.string().min(1).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  is_default: z.boolean().optional(),
});

// List addresses
router.get(
  "/me",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const addresses = addressService.listAddresses(req.user.userId);
    res.json({ success: true, data: addresses });
  }),
);

// Create address
router.post(
  "/me",
  authenticate,
  validate(createAddressSchema),
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const address = addressService.createAddress(
      req.user.userId,
      req.body as Record<string, unknown> & {
        label: string;
        address_line: string;
        city: string;
        postcode: string;
      },
    );
    res.status(201).json({ success: true, data: address });
  }),
);

// Update address
router.put(
  "/me/:id",
  authenticate,
  validate(updateAddressSchema),
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const addressId = parseInt(req.params["id"] ?? "0", 10);
    const address = addressService.updateAddress(
      addressId,
      req.user.userId,
      req.body as Record<string, unknown>,
    );
    res.json({ success: true, data: address });
  }),
);

// Delete address
router.delete(
  "/me/:id",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const addressId = parseInt(req.params["id"] ?? "0", 10);
    addressService.deleteAddress(addressId, req.user.userId);
    res.json({ success: true, message: "Address deleted" });
  }),
);

// Set default
router.patch(
  "/me/:id/default",
  authenticate,
  asyncHandler((req, res) => {
    if (req.user === undefined) return;
    const addressId = parseInt(req.params["id"] ?? "0", 10);
    const address = addressService.setDefaultAddress(
      addressId,
      req.user.userId,
    );
    res.json({ success: true, data: address });
  }),
);

export { router as addressRoutes };
