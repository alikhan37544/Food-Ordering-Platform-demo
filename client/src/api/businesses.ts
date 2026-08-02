import { get, put } from './client';
import type { ApiResponse, Business } from '../types';

export function getBusiness() {
  return get<ApiResponse<Business>>('/business');
}

export function getBySlug(slug: string) {
  return get<ApiResponse<Business>>(`/business/${slug}`);
}

export function getConfig() {
  return get<ApiResponse<Business>>(`/business/config`);
}

export function list() {
  return get<ApiResponse<Business[]>>('/business');
}

export function update(data: Partial<Business>) {
  return put<ApiResponse<Business>>('/business', data);
}