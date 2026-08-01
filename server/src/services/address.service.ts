import { getDb } from "../db/connection.js";
import { NotFoundError } from "../utils/AppError.js";
import type { SavedAddress } from "@food-ordering/shared";

export function listAddresses(
  userId: number,
): readonly SavedAddress[] {
  const db = getDb();
  return db
    .prepare(
      "SELECT * FROM saved_addresses WHERE user_id = ? ORDER BY is_default DESC, created_at DESC",
    )
    .all(userId) as readonly SavedAddress[];
}

export function createAddress(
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
): Record<string, unknown> {
  const db = getDb();

  if (params.is_default === true) {
    db.prepare(
      "UPDATE saved_addresses SET is_default = 0 WHERE user_id = ?",
    ).run(userId);
  }

  const result = db
    .prepare(
      `INSERT INTO saved_addresses (user_id, label, address_line, city, postcode, lat, lng, is_default)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      userId,
      params.label,
      params.address_line,
      params.city,
      params.postcode,
      params.lat ?? null,
      params.lng ?? null,
      params.is_default ? 1 : 0,
    );

  return db
    .prepare("SELECT * FROM saved_addresses WHERE id = ?")
    .get(result.lastInsertRowid) as Record<string, unknown>;
}

export function updateAddress(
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
): Record<string, unknown> {
  const db = getDb();

  const existing = db
    .prepare(
      "SELECT * FROM saved_addresses WHERE id = ? AND user_id = ?",
    )
    .get(addressId, userId);
  if (existing === undefined) {
    throw new NotFoundError("Address not found");
  }

  if (params.is_default === true) {
    db.prepare(
      "UPDATE saved_addresses SET is_default = 0 WHERE user_id = ?",
    ).run(userId);
  }

  const fields: string[] = [];
  const values: unknown[] = [];

  if (params.label !== undefined) {
    fields.push("label = ?");
    values.push(params.label);
  }
  if (params.address_line !== undefined) {
    fields.push("address_line = ?");
    values.push(params.address_line);
  }
  if (params.city !== undefined) {
    fields.push("city = ?");
    values.push(params.city);
  }
  if (params.postcode !== undefined) {
    fields.push("postcode = ?");
    values.push(params.postcode);
  }
  if (params.lat !== undefined) {
    fields.push("lat = ?");
    values.push(params.lat);
  }
  if (params.lng !== undefined) {
    fields.push("lng = ?");
    values.push(params.lng);
  }
  if (params.is_default !== undefined) {
    fields.push("is_default = ?");
    values.push(params.is_default ? 1 : 0);
  }

  if (fields.length > 0) {
    values.push(addressId);
    db.prepare(
      `UPDATE saved_addresses SET ${fields.join(", ")} WHERE id = ?`,
    ).run(...values);
  }

  return db
    .prepare("SELECT * FROM saved_addresses WHERE id = ?")
    .get(addressId) as Record<string, unknown>;
}

export function deleteAddress(
  addressId: number,
  userId: number,
): void {
  const db = getDb();
  const result = db
    .prepare("DELETE FROM saved_addresses WHERE id = ? AND user_id = ?")
    .run(addressId, userId);

  if (result.changes === 0) {
    throw new NotFoundError("Address not found");
  }
}

export function setDefaultAddress(
  addressId: number,
  userId: number,
): Record<string, unknown> {
  const db = getDb();

  const existing = db
    .prepare(
      "SELECT * FROM saved_addresses WHERE id = ? AND user_id = ?",
    )
    .get(addressId, userId);
  if (existing === undefined) {
    throw new NotFoundError("Address not found");
  }

  const setDefault = db.transaction(() => {
    db.prepare(
      "UPDATE saved_addresses SET is_default = 0 WHERE user_id = ?",
    ).run(userId);

    db.prepare(
      "UPDATE saved_addresses SET is_default = 1 WHERE id = ?",
    ).run(addressId);
  });

  setDefault();

  return db
    .prepare("SELECT * FROM saved_addresses WHERE id = ?")
    .get(addressId) as Record<string, unknown>;
}
