import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";

// Single-business mode: business config is derived from environment/config,
// not a database table. This mutable object allows suspend/reactivate/white-label updates.

const currentBusiness: Record<string, unknown> = {
  id: 1,
  name: "Burger Republic",
  slug: "burger-republic",
  logo_url: null,
  primary_color: "#FF5722",
  secondary_color: "#FFFFFF",
  email: null,
  phone: null,
  address: null,
  opening_hours: "{}",
  delivery_radius_km: 5,
  delivery_fee: 3.50,
  free_delivery_threshold: 25,
  min_order_amount: 0,
  tax_rate: 20,
  is_active: true,
  created_at: new Date().toISOString(),
};

export async function listBusinesses(): Promise<readonly Record<string, unknown>[]> {
  return [currentBusiness];
}

export async function getBusinessBySlug(
  slug: string,
): Promise<Record<string, unknown>> {
  if (slug !== (currentBusiness.slug as string)) {
    const db = getDb();
    try {
      const [business] = await db`
        SELECT * FROM businesses WHERE slug = ${slug} AND is_active = TRUE
      ` as Array<Record<string, unknown>> | undefined[];
      if (business !== undefined) return business;
    } catch {
      // Table may not exist — fall through
    }
  }
  return currentBusiness;
}

export async function getBusinessConfig(
  slug: string,
): Promise<Record<string, unknown>> {
  if (slug !== (currentBusiness.slug as string)) {
    const db = getDb();
    try {
      const [business] = await db`
        SELECT id, name, slug, logo_url, primary_color, secondary_color, email, phone, address, opening_hours
        FROM businesses WHERE slug = ${slug} AND is_active = TRUE
      ` as Array<Record<string, unknown>> | undefined[];
      if (business !== undefined) return business;
    } catch {
      // Table may not exist — fall through
    }
  }
  return currentBusiness;
}

export async function getBusinessById(
  id: number,
): Promise<Record<string, unknown>> {
  if (id === (currentBusiness.id as number)) return currentBusiness;
  const db = getDb();
  try {
    const [business] = await db`
      SELECT * FROM businesses WHERE id = ${id}
    ` as Array<Record<string, unknown>> | undefined[];
    if (business !== undefined) return business;
  } catch {
    // Table may not exist — fall through
  }
  throw new NotFoundError(`Business ${id} not found`);
}

export async function updateBusiness(
  id: number,
  updates: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  if (id !== (currentBusiness.id as number)) {
    throw new NotFoundError(`Business ${id} not found`);
  }
  Object.assign(currentBusiness, updates);
  return currentBusiness;
}
