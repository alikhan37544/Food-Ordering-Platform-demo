import { getDb } from "../db/connection.js";
import { NotFoundError, ValidationError } from "../utils/AppError.js";
import type { Business } from "@food-ordering/shared";

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function listBusinesses(): readonly Partial<Business>[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT id, name, slug, logo_url, primary_color, secondary_color, opening_hours, delivery_radius_km, delivery_fee, free_delivery_threshold, min_order_amount, is_active
       FROM businesses WHERE is_active = 1`,
    )
    .all() as readonly Partial<Business>[];
}

export function getBusinessBySlug(
  slug: string,
): Record<string, unknown> {
  const db = getDb();
  const business = db
    .prepare("SELECT * FROM businesses WHERE slug = ? AND is_active = 1")
    .get(slug) as Record<string, unknown> | undefined;

  if (business === undefined) {
    throw new NotFoundError("Business not found");
  }

  return business;
}

export function getBusinessConfig(
  slug: string,
): Record<string, unknown> {
  const db = getDb();
  const business = db
    .prepare(
      `SELECT id, name, slug, logo_url, primary_color, secondary_color, email, phone, address, opening_hours
       FROM businesses WHERE slug = ? AND is_active = 1`,
    )
    .get(slug) as Record<string, unknown> | undefined;

  if (business === undefined) {
    throw new NotFoundError("Business not found");
  }

  return business;
}

export function createBusiness(params: {
  readonly name: string;
  readonly primary_color?: string;
  readonly secondary_color?: string;
  readonly email?: string;
  readonly phone?: string;
  readonly address?: string;
  readonly opening_hours?: string;
  readonly delivery_radius_km?: number;
  readonly delivery_fee?: number;
  readonly free_delivery_threshold?: number;
  readonly min_order_amount?: number;
  readonly tax_rate?: number;
}): Record<string, unknown> {
  const db = getDb();
  const slug = slugify(params.name);

  const existing = db
    .prepare("SELECT id FROM businesses WHERE slug = ?")
    .get(slug);
  if (existing !== undefined) {
    throw new ValidationError(
      "A business with a similar name already exists",
    );
  }

  const result = db
    .prepare(
      `INSERT INTO businesses (name, slug, primary_color, secondary_color, email, phone, address, opening_hours, delivery_radius_km, delivery_fee, free_delivery_threshold, min_order_amount, tax_rate)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      params.name,
      slug,
      params.primary_color ?? "#000000",
      params.secondary_color ?? "#FFFFFF",
      params.email ?? null,
      params.phone ?? null,
      params.address ?? null,
      params.opening_hours ?? "{}",
      params.delivery_radius_km ?? 5,
      params.delivery_fee ?? 0,
      params.free_delivery_threshold ?? 0,
      params.min_order_amount ?? 0,
      params.tax_rate ?? 0,
    );

  const id = result.lastInsertRowid as number;
  return db
    .prepare("SELECT * FROM businesses WHERE id = ?")
    .get(id) as Record<string, unknown>;
}

export function updateBusiness(
  id: number,
  params: {
    readonly name?: string;
    readonly primary_color?: string;
    readonly secondary_color?: string;
    readonly email?: string;
    readonly phone?: string;
    readonly address?: string;
    readonly opening_hours?: string;
    readonly delivery_radius_km?: number;
    readonly delivery_fee?: number;
    readonly free_delivery_threshold?: number;
    readonly min_order_amount?: number;
    readonly tax_rate?: number;
  },
): Record<string, unknown> {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM businesses WHERE id = ?")
    .get(id);
  if (existing === undefined) {
    throw new NotFoundError("Business not found");
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  const mapping: Record<string, string> = {
    name: "name",
    primary_color: "primary_color",
    secondary_color: "secondary_color",
    email: "email",
    phone: "phone",
    address: "address",
    opening_hours: "opening_hours",
    delivery_radius_km: "delivery_radius_km",
    delivery_fee: "delivery_fee",
    free_delivery_threshold: "free_delivery_threshold",
    min_order_amount: "min_order_amount",
    tax_rate: "tax_rate",
  };

  for (const [key, col] of Object.entries(mapping)) {
    const value = (params as Record<string, unknown>)[key];
    if (value !== undefined) {
      fields.push(`${col} = ?`);
      values.push(value);
    }
  }

  if (params.name !== undefined) {
    fields.push("slug = ?");
    values.push(slugify(params.name));
  }

  if (fields.length > 0) {
    values.push(id);
    db.prepare(
      `UPDATE businesses SET ${fields.join(", ")} WHERE id = ?`,
    ).run(...values);
  }

  return db
    .prepare("SELECT * FROM businesses WHERE id = ?")
    .get(id) as Record<string, unknown>;
}

export function deleteBusiness(id: number): void {
  const db = getDb();
  const result = db
    .prepare("UPDATE businesses SET is_active = 0 WHERE id = ?")
    .run(id);

  if (result.changes === 0) {
    throw new NotFoundError("Business not found");
  }
}

export function getBusinessById(
  id: number,
): Record<string, unknown> {
  const db = getDb();
  const business = db
    .prepare("SELECT * FROM businesses WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;

  if (business === undefined) {
    throw new NotFoundError("Business not found");
  }

  return business;
}
