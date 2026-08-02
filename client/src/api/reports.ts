import { get } from './client';
import type { ApiResponse } from '../types';

export interface ReportParams {
  from?: string;
  to?: string;
}

// ── Sales Report ──
export interface SalesReport {
  order_count: number;
  total_sales: number;
  average_order_value: number;
  total_discounts: number;
  total_tax: number;
  total_delivery_fees: number;
  dataPoints: Array<{
    period: string;
    orders: number;
    revenue: number;
  }>;
  period: { from: string; to: string };
}

// ── Product Report (array) ──
export interface ProductReport {
  product_name: string;
  order_count: number;
  total_quantity: number;
  total_revenue: number;
}

// ── Customer Report (object with nested arrays) ──
export interface CustomerReport {
  topCustomers: Array<{
    id: number;
    name: string;
    email: string;
    order_count: number;
    total_spend: number;
  }>;
  newVsReturning: Array<{
    type: string;
    customer_count: number;
  }>;
}

// ── VAT Report ──
export interface VatReport {
  taxable_orders: number;
  total_subtotal: number;
  total_discounts: number;
  total_delivery_fees: number;
  total_tax_collected: number;
  total_gross: number;
  period: { from: string; to: string };
}

// ── Payment Report ──
export interface PaymentReport {
  byType: Array<{
    order_type: string;
    count: number;
    revenue: number;
  }>;
  promoUsage: {
    orders_with_promo: number;
    total_discount_amount: number;
  };
  period: { from: string; to: string };
}

export function getSales(params?: ReportParams) {
  return get<ApiResponse<SalesReport>>(
    '/reports/sales',
    params as Record<string, unknown>
  );
}

export function getProducts(params?: ReportParams) {
  return get<ApiResponse<ProductReport[]>>(
    '/reports/products',
    params as Record<string, unknown>
  );
}

export function getCustomers(params?: ReportParams) {
  return get<ApiResponse<CustomerReport>>(
    '/reports/customers',
    params as Record<string, unknown>
  );
}

export function getVat(params?: ReportParams) {
  return get<ApiResponse<VatReport>>(
    '/reports/vat',
    params as Record<string, unknown>
  );
}

export function getPayments(params?: ReportParams) {
  return get<ApiResponse<PaymentReport>>(
    '/reports/payments',
    params as Record<string, unknown>
  );
}
