import { get, post, put, del, patch } from './client';
import type { ApiResponse, PaginatedResponse, Product } from '../types';

export interface ProductListParams {
  page?: number;
  limit?: number;
  category_id?: number;
  search?: string;
}

export function list(params?: ProductListParams) {
  return get<ApiResponse<Product[]> | PaginatedResponse<Product>>(
    '/products',
    params as Record<string, unknown>
  );
}

export function getById(id: number) {
  return get<ApiResponse<Product>>(`/products/${id}`);
}

export function create(data: Partial<Product>) {
  return post<ApiResponse<Product>>('/products', data);
}

export function update(id: number, data: Partial<Product>) {
  return put<ApiResponse<Product>>(`/products/${id}`, data);
}

export function remove(id: number) {
  return del<ApiResponse<null>>(`/products/${id}`);
}

export function toggleAvailability(id: number) {
  return patch<ApiResponse<Product>>(`/products/${id}/availability`);
}
