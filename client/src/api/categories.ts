import { get, post, put, patch, del } from './client';
import type { ApiResponse, Category } from '../types';

export function list() {
  return get<ApiResponse<Category[]>>('/categories');
}

export function create(data: Partial<Category>) {
  return post<ApiResponse<Category>>('/categories', data);
}

export function update(id: number, data: Partial<Category>) {
  return put<ApiResponse<Category>>(`/categories/${id}`, data);
}

export function remove(id: number) {
  return del<ApiResponse<null>>(`/categories/${id}`);
}

export function reorder(items: { id: number; sort_order: number }[]) {
  return patch<ApiResponse<null>>('/categories/reorder', { items });
}
