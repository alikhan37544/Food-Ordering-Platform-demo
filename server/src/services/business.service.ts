import { getDb } from "../db/connection.js";

// Single-business mode: business config is derived from environment/config,
// not a database table. These functions provide compatibility stubs.

const SINGLE_BUSINESS = {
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
};

export async function listBusinesses(): Promise<readonly Record<string, unknown>[]> {
  return [SINGLE_BUSINESS];
}

export async function getBusinessBySlug(
  slug: string,
): Promise<Record<string, unknown>> {
  if (slug !== SINGLE_BUSINESS.slug) {
    // If a businesses table exists, try that first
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
  return SINGLE_BUSINESS;
}

export async function getBusinessConfig(
  slug: string,
): Promise<Record<string, unknown>> {
  if (slug !== SINGLE_BUSINESS.slug) {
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
  return SINGLE_BUSINESS;
}

export async function getBusinessById(
  id: number,
): Promise<Record<string, unknown>> {
  if (id === SINGLE_BUSINESS.id) return SINGLE_BUSINESS;
  const db = getDb();
  try {
    const [business] = await db`
      SELECT * FROM businesses WHERE id = ${id}
    ` as Array<Record<string, unknown>> | undefined[];
    if (business !== undefined) return business;
  } catch {
    // Table may not exist — fall through
  }
  return SINGLE_BUSINESS;
}
