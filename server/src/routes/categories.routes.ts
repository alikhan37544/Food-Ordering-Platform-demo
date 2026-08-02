import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as categoryService from "../services/category.service.js";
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

const createCategorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  image_url: z.string().optional(),
  sort_order: z.number().int().min(0).optional(),
});

const updateCategorySchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  image_url: z.string().optional(),
  is_active: z.boolean().optional(),
});

const reorderSchema = z.object({
  items: z.array(
    z.object({
      id: z.number().int().positive(),
      sort_order: z.number().int().min(0),
    }),
  ),
});

// Public: list categories
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const categories = await categoryService.listCategories();
    res.json({ success: true, data: categories });
  }),
);

// Merchant/superadmin: create
router.post(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(createCategorySchema),
  asyncHandler(async (req, res) => {
    const category = await categoryService.createCategory({
      ...(req.body as Record<string, unknown>),
    } as { name: string });
    await auditLog(
      req.user?.userId ?? null,
      "category.create",
      "category",
      (category as Record<string, unknown>)["id"] as number,
      {},
      req.ip,
    );
    res.status(201).json({ success: true, data: category });
  }),
);

// Update
router.put(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(updateCategorySchema),
  asyncHandler(async (req, res) => {
    const categoryId = parseInt(req.params["id"] ?? "0", 10);
    const category = await categoryService.updateCategory(
      categoryId,
      req.body as Record<string, unknown>,
    );
    await auditLog(
      req.user?.userId ?? null,
      "category.update",
      "category",
      categoryId,
      {},
      req.ip,
    );
    res.json({ success: true, data: category });
  }),
);

// Delete (soft)
router.delete(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  asyncHandler(async (req, res) => {
    const categoryId = parseInt(req.params["id"] ?? "0", 10);
    await categoryService.deleteCategory(categoryId);
    await auditLog(
      req.user?.userId ?? null,
      "category.delete",
      "category",
      categoryId,
      {},
      req.ip,
    );
    res.json({ success: true, message: "Category deactivated" });
  }),
);

// Reorder
router.patch(
  "/reorder",
  authenticate,
  requireRole("merchant", "superadmin"),
  validate(reorderSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as {
      items: readonly { readonly id: number; readonly sort_order: number }[];
    };
    await categoryService.reorderCategories(body.items);
    res.json({ success: true, message: "Categories reordered" });
  }),
);

export { router as categoryRoutes };
