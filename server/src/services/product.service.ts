import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";
import type { Product, ProductVariant, ProductExtra } from "@food-ordering/shared";

async function getProductVariants(
  productId: number,
): Promise<readonly ProductVariant[]> {
  const db = getDb();
  return await db`
    SELECT * FROM product_variants WHERE product_id = ${productId} ORDER BY price
  ` as readonly ProductVariant[];
}

async function getProductExtras(
  productId: number,
): Promise<readonly ProductExtra[]> {
  const db = getDb();
  return await db`
    SELECT * FROM product_extras WHERE product_id = ${productId} ORDER BY name
  ` as readonly ProductExtra[];
}

export async function listProducts(
  filters?: { readonly category_id?: number; readonly search?: string },
): Promise<readonly Product[]> {
  const db = getDb();

  let query = db`
    SELECT p.*,
           MIN(pv.price) as min_price,
           MAX(pv.price) as max_price
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id AND pv.is_available = TRUE
    WHERE p.is_available = TRUE
  `;

  if (filters?.category_id !== undefined) {
    query = db`${query} AND p.category_id = ${filters.category_id}`;
  }

  if (filters?.search !== undefined && filters.search.length > 0) {
    query = db`${query} AND p.name ILIKE ${`%${filters.search}%`}`;
  }

  query = db`${query} GROUP BY p.id ORDER BY p.name`;

  const rows = await query as Array<Record<string, unknown>>;

  const products: Product[] = [];
  for (const row of rows) {
    const id = row["id"] as number;
    products.push({
      ...row,
      variants: await getProductVariants(id),
      extras: await getProductExtras(id),
    } as unknown as Product);
  }

  return products;
}

export async function getProduct(id: number): Promise<Record<string, unknown>> {
  const db = getDb();
  const [product] = await db`
    SELECT * FROM products WHERE id = ${id}
  ` as Array<Record<string, unknown>> | undefined[];

  if (product === undefined) {
    throw new NotFoundError("Product not found");
  }

  return {
    ...product,
    variants: await getProductVariants(id),
    extras: await getProductExtras(id),
  };
}

export async function createProduct(params: {
  readonly category_id: number;
  readonly name: string;
  readonly description?: string;
  readonly image_url?: string;
  readonly allergens?: readonly string[];
  readonly nutritional_info?: Record<string, unknown>;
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
}): Promise<Record<string, unknown>> {
  const db = getDb();

  const productId = await db.begin(async (tx) => {
    const [inserted] = await tx`
      INSERT INTO products (category_id, name, description, image_url, allergens, nutritional_info, is_available, stock_count)
      VALUES (
        ${params.category_id},
        ${params.name},
        ${params.description ?? null},
        ${params.image_url ?? null},
        ${tx.json(params.allergens ?? [])},
        ${tx.json(params.nutritional_info ?? {})},
        ${params.is_available ?? true},
        ${params.stock_count ?? 0}
      )
      RETURNING id
    `;

    const newId = inserted.id;

    if (params.variants !== undefined) {
      for (const v of params.variants) {
        await tx`
          INSERT INTO product_variants (product_id, name, price, stock, is_available)
          VALUES (${newId}, ${v.name}, ${v.price}, ${v.stock ?? null}, ${v.is_available ?? true})
        `;
      }
    }

    if (params.extras !== undefined) {
      for (const e of params.extras) {
        await tx`
          INSERT INTO product_extras (product_id, name, price, is_required)
          VALUES (${newId}, ${e.name}, ${e.price}, ${e.is_required ?? false})
        `;
      }
    }

    return newId;
  });

  return getProduct(productId);
}

export async function updateProduct(
  id: number,
  params: {
    readonly name?: string;
    readonly description?: string;
    readonly image_url?: string;
    readonly allergens?: readonly string[];
    readonly nutritional_info?: Record<string, unknown>;
    readonly category_id?: number;
    readonly is_available?: boolean;
    readonly stock_count?: number;
  },
): Promise<Record<string, unknown>> {
  const db = getDb();

  const [existing] = await db`SELECT id FROM products WHERE id = ${id}`;
  if (existing === undefined) {
    throw new NotFoundError("Product not found");
  }

  // Build dynamic SET clause using progressive template composition
  let setClause = db``;
  let hasField = false;

  function add(fragment: ReturnType<typeof db>): void {
    if (hasField) {
      setClause = db`${setClause}, ${fragment}`;
    } else {
      setClause = fragment;
      hasField = true;
    }
  }

  if (params.name !== undefined) {
    add(db`name = ${params.name}`);
  }
  if (params.description !== undefined) {
    add(db`description = ${params.description}`);
  }
  if (params.image_url !== undefined) {
    add(db`image_url = ${params.image_url}`);
  }
  if (params.allergens !== undefined) {
    add(db`allergens = ${db.json(params.allergens)}`);
  }
  if (params.nutritional_info !== undefined) {
    add(db`nutritional_info = ${db.json(params.nutritional_info)}`);
  }
  if (params.category_id !== undefined) {
    add(db`category_id = ${params.category_id}`);
  }
  if (params.stock_count !== undefined) {
    add(db`stock_count = ${params.stock_count}`);
  }
  if (params.is_available !== undefined) {
    add(db`is_available = ${params.is_available}`);
  }

  if (hasField) {
    await db`UPDATE products SET ${setClause} WHERE id = ${id}`;
  }

  return getProduct(id);
}

export async function deleteProduct(id: number): Promise<void> {
  const db = getDb();
  const [updated] = await db`
    UPDATE products SET is_available = FALSE WHERE id = ${id} RETURNING id
  ` as Array<{ id: number }> | undefined[];

  if (updated === undefined) {
    throw new NotFoundError("Product not found");
  }
}

export async function toggleAvailability(id: number): Promise<{
  readonly is_available: boolean;
}> {
  const db = getDb();
  const [product] = await db`
    SELECT is_available FROM products WHERE id = ${id}
  ` as Array<{ is_available: boolean }> | undefined[];

  if (product === undefined) {
    throw new NotFoundError("Product not found");
  }

  const newStatus = !product.is_available;
  await db`UPDATE products SET is_available = ${newStatus} WHERE id = ${id}`;

  return { is_available: newStatus };
}
