import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";
import type { Category } from "@food-ordering/shared";

export async function listCategories(): Promise<readonly Category[]> {
  const db = getDb();
  return await db`
    SELECT * FROM categories WHERE is_active = TRUE ORDER BY sort_order ASC
  ` as readonly Category[];
}

export async function getCategory(id: number): Promise<Record<string, unknown>> {
  const db = getDb();
  const [category] = await db`
    SELECT * FROM categories WHERE id = ${id}
  ` as Array<Record<string, unknown>> | undefined[];

  if (category === undefined) {
    throw new NotFoundError("Category not found");
  }

  return category;
}

export async function createCategory(params: {
  readonly name: string;
  readonly description?: string;
  readonly image_url?: string;
  readonly sort_order?: number;
}): Promise<Record<string, unknown>> {
  const db = getDb();

  const [maxRow] = await db`
    SELECT MAX(sort_order) as max_order FROM categories
  ` as Array<{ max_order: number | null }>;

  const sortOrder =
    params.sort_order ?? ((maxRow.max_order ?? 0) + 1);

  const [inserted] = await db`
    INSERT INTO categories (name, description, image_url, sort_order)
    VALUES (${params.name}, ${params.description ?? null}, ${params.image_url ?? null}, ${sortOrder})
    RETURNING id
  `;

  const [category] = await db`
    SELECT * FROM categories WHERE id = ${inserted.id}
  ` as Array<Record<string, unknown>>;

  return category;
}

export async function updateCategory(
  id: number,
  params: {
    readonly name?: string;
    readonly description?: string;
    readonly image_url?: string;
    readonly is_active?: boolean;
  },
): Promise<Record<string, unknown>> {
  const db = getDb();

  const [existing] = await db`SELECT id FROM categories WHERE id = ${id}`;
  if (existing === undefined) {
    throw new NotFoundError("Category not found");
  }

  let setClause = db``;
  let hasField = false;

  if (params.name !== undefined) {
    setClause = hasField ? db`${setClause}, name = ${params.name}` : db`name = ${params.name}`;
    hasField = true;
  }
  if (params.description !== undefined) {
    setClause = hasField ? db`${setClause}, description = ${params.description}` : db`description = ${params.description}`;
    hasField = true;
  }
  if (params.image_url !== undefined) {
    setClause = hasField ? db`${setClause}, image_url = ${params.image_url}` : db`image_url = ${params.image_url}`;
    hasField = true;
  }
  if (params.is_active !== undefined) {
    setClause = hasField ? db`${setClause}, is_active = ${params.is_active}` : db`is_active = ${params.is_active}`;
    hasField = true;
  }

  if (hasField) {
    await db`UPDATE categories SET ${setClause} WHERE id = ${id}`;
  }

  const [category] = await db`
    SELECT * FROM categories WHERE id = ${id}
  ` as Array<Record<string, unknown>>;

  return category;
}

export async function deleteCategory(id: number): Promise<void> {
  const db = getDb();
  const [updated] = await db`
    UPDATE categories SET is_active = FALSE WHERE id = ${id} RETURNING id
  ` as Array<{ id: number }> | undefined[];

  if (updated === undefined) {
    throw new NotFoundError("Category not found");
  }
}

export async function reorderCategories(
  items: readonly { readonly id: number; readonly sort_order: number }[],
): Promise<void> {
  const db = getDb();

  await db.begin(async (tx) => {
    for (const entry of items) {
      await tx`
        UPDATE categories SET sort_order = ${entry.sort_order} WHERE id = ${entry.id}
      `;
    }
  });
}
