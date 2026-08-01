import { get, post, put, del } from './client';
import type { ApiResponse, Business } from '../types';

export function list() {
  return get<ApiResponse<Business[]>>('/businesses');
}

export function getBySlug(slug: string) {
  return get<ApiResponse<Business>>(`/businesses/${slug}`);
}

export function getConfig(slug: string) {
  return get<ApiResponse<Business>>(`/businesses/${slug}/config`);
}

export function create(data: Partial<Business>) {
  return post<ApiResponse<Business>>('/businesses', data);
}

export function update(id: number, data: Partial<Business>) {
  return put<ApiResponse<Business>>(`/businesses/${id}`, data);
}

export function remove(id: number) {
  return del<ApiResponse<null>>(`/businesses/${id}`);
}
