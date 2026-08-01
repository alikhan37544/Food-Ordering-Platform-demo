import { getDb } from "../db/connection.js";
import { NotFoundError, ValidationError } from "../utils/AppError.js";
import type { Product, ProductVariant, ProductExtra } from "@food-ordering/shared";

export function listProducts(
  businessId: number,
  filters?: { readonly category_id?: number; readonly search?: string },
): readonly Product[] {
  const db = getDb();

  let query =
    `SELECT p.*,
            MIN(pv.price) as min_price,
            MAX(pv.price) as max_price
     FROM products p
     LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_available = 1
     WHERE p.business_id = ? AND p.is_available = 1`;

  const params: unknown[] = [businessId];

  if (filters?.category_id !== undefined) {
    query += " AND p.category_id = ?";
    params.push(filters.category_id);
  }

  if (filters?.search !== undefined && filters.search.length > 0) {
    query += " AND p.name LIKE ?";
    params.push(`%${filters.search}%`);
  }

  query += " GROUP BY p.id ORDER BY p.name";

  const rows = db.prepare(query).all(...params) as Array<
    Record<string, unknown>
  >;

  return rows.map((row) => ({
    ...row,
    variants: getProductVariants(row["id"] as number),
    extras: getProductExtras(row["id"] as number),
  })) as unknown as readonly Product[];
}

function getProductVariants(
  productId: number,
): readonly ProductVariant[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM product_variants WHERE product_id = ? ORDER BY price",
    )
    .all(productId) as readonly ProductVariant[];
}

function getProductExtras(
  productId: number,
): readonly ProductExtra[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM product_extras WHERE product_id = ? ORDER BY name",
    )
    .all(productId) as readonly ProductExtra[];
}

export function getProduct(id: number): Record<string, unknown> {
  const db = getDb();
  const product = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;

  if (product === undefined) {
    throw new NotFoundError("Product not found");
  }

  return {
    ...product,
    variants: getProductVariants(id),
    extras: getProductExtras(id),
  };
}

export function createProduct(params: {
  readonly business_id: number;
  readonly category_id: number;
  readonly name: string;
  readonly description?: string;
  readonly image_url?: string;
  readonly allergens?: string;
  readonly nutritional_info?: string;
  readonly is_available?: boolean;
  readonly stock_count?: number;
  readonly variants?: readonly {
    readonly name: string;
    readonly price: number;
    readonly stock?: number;
    readonly is_available?: boolean;
  }[];
  readonly extras?: readonly {
    readonly name: string;
    readonly price: number;
    readonly is_required?: boolean;
  }[];
}): Record<string, unknown> {
  const db = getDb();

  const create = db.transaction(() => {
    const result = db
      .prepare(
        `INSERT INTO products (business_id, category_id, name, description, image_url, allergens, nutritional_info, is_available, stock_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        params.business_id,
        params.category_id,
        params.name,
        params.description ?? null,
        params.image_url ?? null,
        params.allergens ?? "[]",
        params.nutritional_info ?? "{}",
        params.is_available !== undefined
          ? params.is_available
            ? 1
            : 0
          : 1,
        params.stock_count ?? 0,
      );

    const productId = result.lastInsertRowid as number;

    if (params.variants !== undefined) {
      const vStmt = db.prepare(
        `INSERT INTO product_variants (product_id, name, price, stock, is_available)
         VALUES (?, ?, ?, ?, ?)`,
      );
      for (const v of params.variants) {
        vStmt.run(
          productId,
          v.name,
          v.price,
          v.stock ?? null,
          v.is_available !== undefined ? (v.is_available ? 1 : 0) : 1,
        );
      }
    }

    if (params.extras !== undefined) {
      const eStmt = db.prepare(
        `INSERT INTO product_extras (product_id, name, price, is_required)
         VALUES (?, ?, ?, ?)`,
      );
      for (const e of params.extras) {
        eStmt.run(
          productId,
          e.name,
          e.price,
          e.is_required ? 1 : 0,
        );
      }
    }

    return productId;
  });

  const productId = create();
  return getProduct(productId);
}

export function updateProduct(
  id: number,
  params: {
    readonly name?: string;
    readonly description?: string;
    readonly image_url?: string;
    readonly allergens?: string;
    readonly nutritional_info?: string;
    readonly category_id?: number;
    readonly is_available?: boolean;
    readonly stock_count?: number;
  },
): Record<string, unknown> {
  const db = getDb();

  const existing = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(id);
  if (existing === undefined) {
    throw new NotFoundError("Product not found");
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  const mapping: Record<string, string> = {
    name: "name",
    description: "description",
    image_url: "image_url",
    allergens: "allergens",
    nutritional_info: "nutritional_info",
    category_id: "category_id",
    stock_count: "stock_count",
  };

  for (const [key, col] of Object.entries(mapping)) {
    const value = (params as Record<string, unknown>)[key];
    if (value !== undefined) {
      fields.push(`${col} = ?`);
      values.push(value);
    }
  }

  if (params.is_available !== undefined) {
    fields.push("is_available = ?");
    values.push(params.is_available ? 1 : 0);
  }

  if (fields.length > 0) {
    values.push(id);
    db.prepare(
      `UPDATE products SET ${fields.join(", ")} WHERE id = ?`,
    ).run(...values);
  }

  return getProduct(id);
}

export function deleteProduct(id: number): void {
  const db = getDb();
  const result = db
    .prepare("UPDATE products SET is_available = 0 WHERE id = ?")
    .run(id);

  if (result.changes === 0) {
    throw new NotFoundError("Product not found");
  }
}

export function toggleAvailability(id: number): {
  readonly is_available: boolean;
} {
  const db = getDb();
  const product = db
    .prepare("SELECT is_available FROM products WHERE id = ?")
    .get(id) as { is_available: number } | undefined;

  if (product === undefined) {
    throw new NotFoundError("Product not found");
  }

  const newStatus = product.is_available === 0 ? 1 : 0;
  db.prepare("UPDATE products SET is_available = ? WHERE id = ?").run(
    newStatus,
    id,
  );

  return { is_available: newStatus === 1 };
}
