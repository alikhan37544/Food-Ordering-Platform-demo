import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { enforceBusinessScope } from "../middleware/business-scope.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as productService from "../services/product.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router({ mergeParams: true });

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

const variantSchema = z.object({
  name: z.string().min(1),
  price: z.number().positive(),
  stock: z.number().int().min(0).optional(),
  is_available: z.boolean().optional(),
});

const extraSchema = z.object({
  name: z.string().min(1),
  price: z.number().min(0),
  is_required: z.boolean().optional(),
});

const createProductSchema = z.object({
  name: z.string().min(1),
  category_id: z.number().int().positive(),
  description: z.string().optional(),
  image_url: z.string().optional(),
  allergens: z.string().optional(),
  nutritional_info: z.string().optional(),
  is_available: z.boolean().optional(),
  stock_count: z.number().int().min(0).optional(),
  variants: z.array(variantSchema).optional(),
  extras: z.array(extraSchema).optional(),
});

const updateProductSchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  image_url: z.string().optional(),
  allergens: z.string().optional(),
  nutritional_info: z.string().optional(),
  category_id: z.number().int().positive().optional(),
  is_available: z.boolean().optional(),
  stock_count: z.number().int().min(0).optional(),
});

const searchQuerySchema = z.object({
  category_id: z
    .string()
    .optional()
    .transform((v) => (v !== undefined ? parseInt(v, 10) : undefined)),
  search: z.string().optional(),
});

function getBusinessId(req: Request): number {
  const bId = req.params["businessId"];
  if (bId === undefined) throw new Error("businessId param required");
  return parseInt(bId, 10);
}

// List products
router.get(
  "/",
  validate(searchQuerySchema, "query"),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const query = req.query as {
      category_id?: string;
      search?: string;
    };
    const products = productService.listProducts(businessId, {
      category_id: query.category_id !== undefined
        ? parseInt(query.category_id, 10)
        : undefined,
      search: query.search,
    });
    res.json({ success: true, data: products });
  }),
);

// Get single product
router.get(
  "/:id",
  asyncHandler((req, res) => {
    const productId = parseInt(req.params["id"] ?? "0", 10);
    const product = productService.getProduct(productId);
    res.json({ success: true, data: product });
  }),
);

// Create product
router.post(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(createProductSchema),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const product = productService.createProduct({
      business_id: businessId,
      ...(req.body as Record<string, unknown>),
    } as { business_id: number; category_id: number; name: string });
    auditLog(req, {
      action: "product.create",
      entityType: "product",
      entityId: (product as Record<string, unknown>)["id"] as number,
    });
    res.status(201).json({ success: true, data: product });
  }),
);

// Update product
router.put(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(updateProductSchema),
  asyncHandler((req, res) => {
    const productId = parseInt(req.params["id"] ?? "0", 10);
    const product = productService.updateProduct(
      productId,
      req.body as Record<string, unknown>,
    );
    auditLog(req, {
      action: "product.update",
      entityType: "product",
      entityId: productId,
    });
    res.json({ success: true, data: product });
  }),
);

// Delete product (soft)
router.delete(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  asyncHandler((req, res) => {
    const productId = parseInt(req.params["id"] ?? "0", 10);
    productService.deleteProduct(productId);
    auditLog(req, {
      action: "product.delete",
      entityType: "product",
      entityId: productId,
    });
    res.json({ success: true, message: "Product deactivated" });
  }),
);

// Toggle availability
router.patch(
  "/:id/availability",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  asyncHandler((req, res) => {
    const productId = parseInt(req.params["id"] ?? "0", 10);
    const result = productService.toggleAvailability(productId);
    res.json({ success: true, data: result });
  }),
);

export { router as productRoutes };
