import { get } from './client';
import type { ApiResponse } from '../types';

export interface ReportParams {
  from?: string;
  to?: string;
}

export interface SalesReport {
  total_sales: number;
  order_count: number;
  average_order_value: number;
  by_date: { date: string; total: number; count: number }[];
}

export interface ProductReport {
  product_id: number;
  product_name: string;
  quantity_sold: number;
  revenue: number;
}

export interface CustomerReport {
  user_id: number;
  user_name: string;
  total_orders: number;
  total_spent: number;
  last_order_date: string;
}

export interface VatReport {
  total_tax: number;
  by_month: { month: string; tax: number }[];
}

export interface PaymentReport {
  delivery_count: number;
  collection_count: number;
  promo_usage_count: number;
  by_method: { method: string; count: number; total: number }[];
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
  return get<ApiResponse<CustomerReport[]>>(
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
