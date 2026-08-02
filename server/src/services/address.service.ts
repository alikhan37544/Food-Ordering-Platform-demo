import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";
import type { SavedAddress } from "@food-ordering/shared";

export async function listAddresses(
  userId: number,
): Promise<readonly SavedAddress[]> {
  const db = getDb();
  return await db`
    SELECT * FROM saved_addresses WHERE user_id = ${userId} ORDER BY is_default DESC, created_at DESC
  ` as readonly SavedAddress[];
}

export async function createAddress(
  userId: number,
  params: {
    readonly label: string;
    readonly address_line: string;
    readonly city: string;
    readonly postcode: string;
    readonly lat?: number;
    readonly lng?: number;
    readonly is_default?: boolean;
  },
): Promise<Record<string, unknown>> {
  const db = getDb();

  if (params.is_default === true) {
    await db`
      UPDATE saved_addresses SET is_default = FALSE WHERE user_id = ${userId}
    `;
  }

  const [inserted] = await db`
    INSERT INTO saved_addresses (user_id, label, address_line, city, postcode, lat, lng, is_default)
    VALUES (
      ${userId},
      ${params.label},
      ${params.address_line},
      ${params.city},
      ${params.postcode},
      ${params.lat ?? null},
      ${params.lng ?? null},
      ${params.is_default ?? false}
    )
    RETURNING id
  `;

  const [address] = await db`
    SELECT * FROM saved_addresses WHERE id = ${inserted.id}
  ` as Array<Record<string, unknown>>;

  return address;
}

export async function updateAddress(
  addressId: number,
  userId: number,
  params: {
    readonly label?: string;
    readonly address_line?: string;
    readonly city?: string;
    readonly postcode?: string;
    readonly lat?: number;
    readonly lng?: number;
    readonly is_default?: boolean;
  },
): Promise<Record<string, unknown>> {
  const db = getDb();

  const [existing] = await db`
    SELECT id FROM saved_addresses WHERE id = ${addressId} AND user_id = ${userId}
  `;
  if (existing === undefined) {
    throw new NotFoundError("Address not found");
  }

  if (params.is_default === true) {
    await db`
      UPDATE saved_addresses SET is_default = FALSE WHERE user_id = ${userId}
    `;
  }

  let setClause = db``;
  let hasField = false;

  function add(fragment: ReturnType<typeof db>): void {
    setClause = hasField ? db`${setClause}, ${fragment}` : fragment;
    hasField = true;
  }

  if (params.label !== undefined) {
    add(db`label = ${params.label}`);
  }
  if (params.address_line !== undefined) {
    add(db`address_line = ${params.address_line}`);
  }
  if (params.city !== undefined) {
    add(db`city = ${params.city}`);
  }
  if (params.postcode !== undefined) {
    add(db`postcode = ${params.postcode}`);
  }
  if (params.lat !== undefined) {
    add(db`lat = ${params.lat}`);
  }
  if (params.lng !== undefined) {
    add(db`lng = ${params.lng}`);
  }
  if (params.is_default !== undefined) {
    add(db`is_default = ${params.is_default}`);
  }

  if (hasField) {
    await db`UPDATE saved_addresses SET ${setClause} WHERE id = ${addressId}`;
  }

  const [address] = await db`
    SELECT * FROM saved_addresses WHERE id = ${addressId}
  ` as Array<Record<string, unknown>>;

  return address;
}

export async function deleteAddress(
  addressId: number,
  userId: number,
): Promise<void> {
  const db = getDb();
  const [deleted] = await db`
    DELETE FROM saved_addresses WHERE id = ${addressId} AND user_id = ${userId} RETURNING id
  ` as Array<{ id: number }> | undefined[];

  if (deleted === undefined) {
    throw new NotFoundError("Address not found");
  }
}

export async function setDefaultAddress(
  addressId: number,
  userId: number,
): Promise<Record<string, unknown>> {
  const db = getDb();

  const [existing] = await db`
    SELECT id FROM saved_addresses WHERE id = ${addressId} AND user_id = ${userId}
  `;
  if (existing === undefined) {
    throw new NotFoundError("Address not found");
  }

  await db.begin(async (tx) => {
    await tx`
      UPDATE saved_addresses SET is_default = FALSE WHERE user_id = ${userId}
    `;
    await tx`
      UPDATE saved_addresses SET is_default = TRUE WHERE id = ${addressId}
    `;
  });

  const [address] = await db`
    SELECT * FROM saved_addresses WHERE id = ${addressId}
  ` as Array<Record<string, unknown>>;

  return address;
}
