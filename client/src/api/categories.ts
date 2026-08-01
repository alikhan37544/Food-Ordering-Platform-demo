import { get, post, put, del } from './client';
import type { ApiResponse, Category } from '../types';

export function list(businessId: number) {
  return get<ApiResponse<Category[]>>(`/businesses/${businessId}/categories`);
}

export function create(businessId: number, data: Partial<Category>) {
  return post<ApiResponse<Category>>(`/businesses/${businessId}/categories`, data);
}

export function update(businessId: number, id: number, data: Partial<Category>) {
  return put<ApiResponse<Category>>(`/businesses/${businessId}/categories/${id}`, data);
}

export function remove(businessId: number, id: number) {
  return del<ApiResponse<null>>(`/businesses/${businessId}/categories/${id}`);
}

export function reorder(businessId: number, items: { id: number; sort_order: number }[]) {
  return put<ApiResponse<null>>(`/businesses/${businessId}/categories/reorder`, { items });
}
