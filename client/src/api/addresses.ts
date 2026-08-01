import { get, post, put, del } from './client';
import type { ApiResponse, SavedAddress } from '../types';

export function list() {
  return get<ApiResponse<SavedAddress[]>>('/addresses');
}

export function create(data: Partial<SavedAddress>) {
  return post<ApiResponse<SavedAddress>>('/addresses', data);
}

export function update(id: number, data: Partial<SavedAddress>) {
  return put<ApiResponse<SavedAddress>>(`/addresses/${id}`, data);
}

export function remove(id: number) {
  return del<ApiResponse<null>>(`/addresses/${id}`);
}

export function setDefault(id: number) {
  return put<ApiResponse<SavedAddress>>(`/addresses/${id}/default`);
}
