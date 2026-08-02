import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as productService from "../services/product.service.js";
import type { Request, Response, NextFunction } from "express";

const router = Router();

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
  page: z
    .string()
    .transform(Number)
    .pipe(z.number().int().positive())
    .optional()
    .default("1"),
  limit: z
    .string()
    .transform(Number)
    .pipe(z.number().int().min(1).max(100))
    .optional()
    .default("20"),
});

// List products
router.get(
  "/",
  validate(searchQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const query = req.query as {
      category_id?: string;
      search?: string;
      page?: string;
      limit?: string;
    };
    const page = query.page !== undefined ? parseInt(query.page, 10) : 1;
    const limit = query.limit !== undefined ? parseInt(query.limit, 10) : 20;
    const result = await productService.listProducts({
      category_id: query.category_id !== undefined
        ? parseInt(query.category_id, 10)
        : undefined,
      search: query.search,
      page,
      limit,
    });
    res.json({
      success: true,
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    });
  }),
);

// Get single product
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const productId = parseInt(req.params["id"] ?? "0", 10);
    const product = await productService.getProduct(productId);
    res.json({ success: true, data: product });
  }),
);

// Create product
router.post(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(createProductSchema),
  asyncHandler(async (req, res) => {
    const product = await productService.createProduct({
      ...(req.body as Record<string, unknown>),
    } as { category_id: number; name: string });
    await auditLog(
      req.user?.userId ?? null,
      "product.create",
      "product",
      (product as Record<string, unknown>)["id"] as number,
      {},
      req.ip,
    );
    res.status(201).json({ success: true, data: product });
  }),
);

// Update product
router.put(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(updateProductSchema),
  asyncHandler(async (req, res) => {
    const productId = parseInt(req.params["id"] ?? "0", 10);
    const product = await productService.updateProduct(
      productId,
      req.body as Record<string, unknown>,
    );
    await auditLog(
      req.user?.userId ?? null,
      "product.update",
      "product",
      productId,
      {},
      req.ip,
    );
    res.json({ success: true, data: product });
  }),
);

// Delete product (soft)
router.delete(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  asyncHandler(async (req, res) => {
    const productId = parseInt(req.params["id"] ?? "0", 10);
    await productService.deleteProduct(productId);
    await auditLog(
      req.user?.userId ?? null,
      "product.delete",
      "product",
      productId,
      {},
      req.ip,
    );
    res.json({ success: true, message: "Product deactivated" });
  }),
);

// Toggle availability
router.patch(
  "/:id/availability",
  authenticate,
  requireRole("merchant", "superadmin"),
  asyncHandler(async (req, res) => {
    const productId = parseInt(req.params["id"] ?? "0", 10);
    const result = await productService.toggleAvailability(productId);
    res.json({ success: true, data: result });
  }),
);

export { router as productRoutes };
