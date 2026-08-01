import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";
import type { Category } from "@food-ordering/shared";

export function listCategories(
  businessId: number,
): readonly Category[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM categories WHERE business_id = ? AND is_active = 1 ORDER BY sort_order ASC`,
    )
    .all(businessId) as readonly Category[];
}

export function getCategory(id: number): Record<string, unknown> {
  const db = getDb();
  const category = db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;

  if (category === undefined) {
    throw new NotFoundError("Category not found");
  }

  return category;
}

export function createCategory(params: {
  readonly business_id: number;
  readonly name: string;
  readonly description?: string;
  readonly image_url?: string;
  readonly sort_order?: number;
}): Record<string, unknown> {
  const db = getDb();

  const maxOrder = db
    .prepare(
      "SELECT MAX(sort_order) as max_order FROM categories WHERE business_id = ?",
    )
    .get(params.business_id) as { max_order: number | null };

  const sortOrder =
    params.sort_order ?? ((maxOrder.max_order ?? 0) + 1);

  const result = db
    .prepare(
      `INSERT INTO categories (business_id, name, description, image_url, sort_order)
       VALUES (?, ?, ?, ?, ?)`,
    )
    .run(
      params.business_id,
      params.name,
      params.description ?? null,
      params.image_url ?? null,
      sortOrder,
    );

  return db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .get(result.lastInsertRowid) as Record<string, unknown>;
}

export function updateCategory(
  id: number,
  params: {
    readonly name?: string;
    readonly description?: string;
    readonly image_url?: string;
    readonly is_active?: boolean;
  },
): Record<string, unknown> {
  const db = getDb();

  const existing = db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .get(id);
  if (existing === undefined) {
    throw new NotFoundError("Category not found");
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  if (params.name !== undefined) {
    fields.push("name = ?");
    values.push(params.name);
  }
  if (params.description !== undefined) {
    fields.push("description = ?");
    values.push(params.description);
  }
  if (params.image_url !== undefined) {
    fields.push("image_url = ?");
    values.push(params.image_url);
  }
  if (params.is_active !== undefined) {
    fields.push("is_active = ?");
    values.push(params.is_active ? 1 : 0);
  }

  if (fields.length > 0) {
    values.push(id);
    db.prepare(
      `UPDATE categories SET ${fields.join(", ")} WHERE id = ?`,
    ).run(...values);
  }

  return db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .get(id) as Record<string, unknown>;
}

export function deleteCategory(id: number): void {
  const db = getDb();
  const result = db
    .prepare("UPDATE categories SET is_active = 0 WHERE id = ?")
    .run(id);

  if (result.changes === 0) {
    throw new NotFoundError("Category not found");
  }
}

export function reorderCategories(
  items: readonly { readonly id: number; readonly sort_order: number }[],
): void {
  const db = getDb();
  const stmt = db.prepare(
    "UPDATE categories SET sort_order = ? WHERE id = ?",
  );

  const reorder = db.transaction(
    (
      entries: readonly {
        readonly id: number;
        readonly sort_order: number;
      }[],
    ) => {
      for (const entry of entries) {
        stmt.run(entry.sort_order, entry.id);
      }
    },
  );

  reorder(items);
}
