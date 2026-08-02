// ============================================================
// Shared Types for Burger Republic — Single-Tenant Burger Joint
// ============================================================

// --- Literal Union Types (no enums — as const + union per TS iron list) ---

export const USER_ROLES = ["customer", "merchant", "superadmin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ORDER_STATUSES = [
  "pending",
  "accepted",
  "preparing",
  "ready",
  "out_for_delivery",
  "delivered",
  "completed",
  "cancelled",
  "refunded",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_TYPES = ["delivery", "collection"] as const;
export type OrderType = (typeof ORDER_TYPES)[number];

export const DISCOUNT_TYPES = ["percentage", "fixed"] as const;
export type DiscountType = (typeof DISCOUNT_TYPES)[number];

export const LOYALTY_TRANSACTION_TYPES = [
  "earn",
  "redeem",
  "birthday",
  "referral",
] as const;
export type LoyaltyTransactionType = (typeof LOYALTY_TRANSACTION_TYPES)[number];

export const NOTIFICATION_TYPES = [
  "order_received",
  "order_accepted",
  "order_preparing",
  "order_ready",
  "order_out_for_delivery",
  "order_delivered",
  "order_cancelled",
  "promo",
  "loyalty",
  "system",
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

// --- Value Types ---

/**
 * Nutritional information per serving at Burger Republic.
 */
export interface NutritionInfo {
  readonly calories: number;
  readonly protein_grams: number;
  readonly carbs_grams: number;
  readonly fat_grams: number;
  readonly fibre_grams: number;
  readonly salt_grams: number;
}

/**
 * UK postal address for Burger Republic deliveries and collections.
 */
export interface Address {
  readonly line1: string;
  readonly line2?: string;
  readonly city: string;
  readonly postcode: string;
  readonly country: string;
}

// --- Domain Interfaces ---

export interface User {
  readonly id: number;
  readonly email: string;
  readonly name: string;
  readonly password_hash: string;
  readonly phone: string | null;
  readonly role: UserRole;
  readonly loyalty_points: number;
  readonly marketing_opt_in: boolean;
  readonly birthday: string | null;
  readonly referral_code: string | null;
  readonly referred_by: number | null;
  readonly is_active: boolean;
  readonly created_at: string;
}

export interface Category {
  readonly id: number;
  readonly name: string;
  readonly description: string | null;
  readonly image_url: string | null;
  readonly sort_order: number;
  readonly is_active: boolean;
  readonly created_at: string;
}

export interface ProductVariant {
  readonly id: number;
  readonly product_id: number;
  readonly name: string;
  readonly price: number;
  readonly stock: number | null;
  readonly is_available: boolean;
}

export interface ProductExtra {
  readonly id: number;
  readonly product_id: number;
  readonly name: string;
  readonly price: number;
  readonly is_required: boolean;
}

export interface Product {
  readonly id: number;
  readonly category_id: number;
  readonly name: string;
  readonly description: string | null;
  readonly image_url: string | null;
  readonly allergens: string; // JSON string of allergens
  readonly nutritional_info: NutritionInfo | null;
  readonly is_available: boolean;
  readonly stock_count: number;
  readonly created_at: string;
  // Joined fields
  readonly variants: readonly ProductVariant[];
  readonly extras: readonly ProductExtra[];
  readonly min_price: number | null;
  readonly max_price: number | null;
}

export interface OrderItemExtra {
  readonly id: number;
  readonly order_item_id: number;
  readonly product_extra_id: number;
  readonly name: string;
  readonly price: number;
}

export interface OrderItem {
  readonly id: number;
  readonly order_id: number;
  readonly product_id: number;
  readonly product_variant_id: number | null;
  readonly product_name: string;
  readonly variant_name: string | null;
  readonly quantity: number;
  readonly unit_price: number;
  readonly special_instructions: string | null;
  readonly nutrition_snapshot: NutritionInfo | null;
  readonly extras: readonly OrderItemExtra[];
}

export interface Order {
  readonly id: number;
  readonly user_id: number | null;
  readonly guest_email: string | null;
  readonly guest_name: string | null;
  readonly order_type: OrderType;
  readonly scheduled_time: string | null;
  readonly status: OrderStatus;
  readonly subtotal: number;
  readonly delivery_fee: number;
  readonly tax: number;
  readonly discount: number;
  readonly total: number;
  readonly currency: string; // ISO 4217, e.g. "GBP"
  readonly delivery_address: string | null; // JSON-encoded Address
  readonly notes: string | null;
  readonly promo_code: string | null;
  readonly payment_intent_id: string | null;
  readonly created_at: string;
  readonly updated_at: string;
  // Joined fields
  readonly items: readonly OrderItem[];
  readonly timestamps?: Record<string, string>;
}

export interface PromoCode {
  readonly id: number;
  readonly code: string;
  readonly discount_type: DiscountType;
  readonly discount_value: number;
  readonly min_order_amount: number;
  readonly max_uses: number | null;
  readonly current_uses: number;
  readonly is_first_order_only: boolean;
  readonly starts_at: string | null;
  readonly expires_at: string | null;
  readonly is_active: boolean;
  readonly created_at: string;
}

export interface Review {
  readonly id: number;
  readonly order_id: number;
  readonly user_id: number;
  readonly rating: number;
  readonly comment: string | null;
  readonly created_at: string;
  readonly user_name: string | null;
}

export interface SavedAddress {
  readonly id: number;
  readonly user_id: number;
  readonly label: string;
  readonly address_line: string;
  readonly city: string;
  readonly postcode: string;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly is_default: boolean;
  readonly created_at: string;
}

export interface Notification {
  readonly id: number;
  readonly user_id: number;
  readonly title: string;
  readonly body: string;
  readonly type: NotificationType;
  readonly order_id: number | null;
  readonly is_read: boolean;
  readonly created_at: string;
}

export interface LoyaltyTransaction {
  readonly id: number;
  readonly user_id: number;
  readonly points: number;
  readonly type: LoyaltyTransactionType;
  readonly order_id: number | null;
  readonly description: string;
  readonly created_at: string;
}

export interface AuditLog {
  readonly id: number;
  readonly user_id: number | null;
  readonly action: string;
  readonly entity_type: string;
  readonly entity_id: number | null;
  readonly details: string;
  readonly ip_address: string | null;
  readonly created_at: string;
}

/**
 * Single-tenant business configuration for Burger Republic.
 * One business per deployment — no slug-based multi-tenancy.
 */
export interface Business {
  readonly id: number;
  readonly name: string;
  readonly slug: string;
  readonly email: string | null;
  readonly phone: string | null;
  readonly address: string | null;
  readonly logo_url: string | null;
  readonly primary_color: string;
  readonly secondary_color: string;
  readonly delivery_radius_km: number;
  readonly delivery_fee: number;
  readonly free_delivery_threshold: number;
  readonly min_order_amount: number;
  readonly tax_rate: number;
  readonly is_active: boolean;
  readonly closure_message: string | null;
  readonly created_at: string;
}

// --- API Response Wrappers ---

export interface ApiResponse<T> {
  readonly success: boolean;
  readonly data: T | null;
  readonly error: string | null;
  readonly message: string | null;
}

export interface PaginatedResponse<T> {
  readonly success: boolean;
  readonly data: readonly T[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
  readonly error: string | null;
  readonly message: string | null;
}
