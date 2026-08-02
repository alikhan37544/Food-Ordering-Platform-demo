import { get, post, patch } from './client';
import type { ApiResponse, Order, OrderStatus } from '../types';

export interface PlaceOrderData {
  order_type: string;
  items: {
    productId: number;
    variantId?: number;
    quantity: number;
    specialInstructions?: string;
    extras?: { extraId: number }[];
  }[];
  delivery_address?: string;
  notes?: string;
  promo_code?: string;
  scheduled_time?: string;
  guest_email?: string;
  guest_name?: string;
}

export interface OrderListParams {
  page?: number;
  limit?: number;
  status?: OrderStatus;
}

export function place(data: PlaceOrderData) {
  return post<ApiResponse<Order>>('/orders', data);
}

export function list(params?: OrderListParams) {
  return get<ApiResponse<Order[]>>(
    '/orders',
    params as Record<string, unknown>
  );
}

export function getById(id: number) {
  return get<ApiResponse<Order>>(`/orders/${id}`);
}

export function updateStatus(id: number, status: OrderStatus) {
  return patch<ApiResponse<Order>>(`/orders/${id}/status`, { status });
}

export function track(id: number) {
  return get<ApiResponse<Order>>(`/orders/track/${id}`);
}

export function reorder(id: number) {
  return post<ApiResponse<Order>>(`/orders/${id}/reorder`);
}
