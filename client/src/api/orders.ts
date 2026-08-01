import { get, post, put } from './client';
import type { ApiResponse, Order, OrderStatus } from '../types';

export interface PlaceOrderData {
  order_type: string;
  items: {
    product_id: number;
    product_variant_id?: number;
    quantity: number;
    special_instructions?: string;
    extra_ids?: number[];
  }[];
  delivery_address?: Record<string, string>;
  notes?: string;
  promo_code?: string;
  scheduled_time?: string;
}

export interface OrderListParams {
  page?: number;
  limit?: number;
  status?: OrderStatus;
}

export function place(businessId: number, data: PlaceOrderData) {
  return post<ApiResponse<Order>>(`/businesses/${businessId}/orders`, data);
}

export function list(businessId: number, params?: OrderListParams) {
  return get<ApiResponse<Order[]>>(
    `/businesses/${businessId}/orders`,
    params as Record<string, unknown>
  );
}

export function getById(businessId: number, id: number) {
  return get<ApiResponse<Order>>(`/businesses/${businessId}/orders/${id}`);
}

export function updateStatus(businessId: number, id: number, status: OrderStatus) {
  return put<ApiResponse<Order>>(`/businesses/${businessId}/orders/${id}/status`, { status });
}

export function track(id: number) {
  return get<ApiResponse<Order>>(`/orders/${id}/track`);
}

export function reorder(id: number) {
  return post<ApiResponse<Order>>(`/orders/${id}/reorder`);
}
