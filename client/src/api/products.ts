import { get, post, put, del } from './client';
import type { ApiResponse, PaginatedResponse, Product } from '../types';

export interface ProductListParams {
  page?: number;
  limit?: number;
  category_id?: number;
  search?: string;
}

export function list(businessId: number, params?: ProductListParams) {
  return get<ApiResponse<Product[]> | PaginatedResponse<Product>>(
    `/businesses/${businessId}/products`,
    params as Record<string, unknown>
  );
}

export function getById(businessId: number, id: number) {
  return get<ApiResponse<Product>>(`/businesses/${businessId}/products/${id}`);
}

export function create(businessId: number, data: Partial<Product>) {
  return post<ApiResponse<Product>>(`/businesses/${businessId}/products`, data);
}

export function update(businessId: number, id: number, data: Partial<Product>) {
  return put<ApiResponse<Product>>(`/businesses/${businessId}/products/${id}`, data);
}

export function remove(businessId: number, id: number) {
  return del<ApiResponse<null>>(`/businesses/${businessId}/products/${id}`);
}

export function toggleAvailability(businessId: number, id: number) {
  return put<ApiResponse<Product>>(`/businesses/${businessId}/products/${id}/toggle-availability`);
}
