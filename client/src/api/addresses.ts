import { get, post, put, del, patch } from './client';
import type { ApiResponse, SavedAddress } from '../types';

export function list() {
  return get<ApiResponse<SavedAddress[]>>('/users/me/addresses/me');
}

export function create(data: Partial<SavedAddress>) {
  return post<ApiResponse<SavedAddress>>('/users/me/addresses/me', data);
}

export function update(id: number, data: Partial<SavedAddress>) {
  return put<ApiResponse<SavedAddress>>(`/users/me/addresses/me/${id}`, data);
}

export function remove(id: number) {
  return del<ApiResponse<null>>(`/users/me/addresses/me/${id}`);
}

export function setDefault(id: number) {
  return patch<ApiResponse<SavedAddress>>(`/users/me/addresses/me/${id}/default`);
}
