import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth.js";
import { requireRole } from "../middleware/role-guard.js";
import { enforceBusinessScope } from "../middleware/business-scope.js";
import { validate } from "../middleware/validate.js";
import { auditLog } from "../middleware/audit-log.js";
import * as categoryService from "../services/category.service.js";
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

function getBusinessId(req: Request): number {
  const bId = req.params["businessId"];
  if (bId === undefined) throw new Error("businessId param required");
  return parseInt(bId, 10);
}

// Public: list categories
router.get(
  "/",
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const categories = categoryService.listCategories(businessId);
    res.json({ success: true, data: categories });
  }),
);

// Merchant/superadmin: create
router.post(
  "/",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(createCategorySchema),
  asyncHandler((req, res) => {
    const businessId = getBusinessId(req);
    const category = categoryService.createCategory({
      business_id: businessId,
      ...(req.body as Record<string, unknown>),
    } as { business_id: number; name: string });
    auditLog(req, {
      action: "category.create",
      entityType: "category",
      entityId: (category as Record<string, unknown>)["id"] as number,
    });
    res.status(201).json({ success: true, data: category });
  }),
);

// Update
router.put(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(updateCategorySchema),
  asyncHandler((req, res) => {
    const categoryId = parseInt(req.params["id"] ?? "0", 10);
    const category = categoryService.updateCategory(
      categoryId,
      req.body as Record<string, unknown>,
    );
    auditLog(req, {
      action: "category.update",
      entityType: "category",
      entityId: categoryId,
    });
    res.json({ success: true, data: category });
  }),
);

// Delete (soft)
router.delete(
  "/:id",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  asyncHandler((req, res) => {
    const categoryId = parseInt(req.params["id"] ?? "0", 10);
    categoryService.deleteCategory(categoryId);
    auditLog(req, {
      action: "category.delete",
      entityType: "category",
      entityId: categoryId,
    });
    res.json({ success: true, message: "Category deactivated" });
  }),
);

// Reorder
router.patch(
  "/reorder",
  authenticate,
  requireRole("merchant", "superadmin"),
  enforceBusinessScope,
  validate(reorderSchema),
  asyncHandler((req, res) => {
    const body = req.body as {
      items: readonly { readonly id: number; readonly sort_order: number }[];
    };
    categoryService.reorderCategories(body.items);
    res.json({ success: true, message: "Categories reordered" });
  }),
);

export { router as categoryRoutes };
