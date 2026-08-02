import { get, post, put, del } from './client';
import type { ApiResponse, PromoCode } from '../types';

export interface ValidatePromoData {
  code: string;
  subtotal: number;
  userId?: number;
}

export function list() {
  return get<ApiResponse<PromoCode[]>>('/promos');
}

export function create(data: Partial<PromoCode>) {
  return post<ApiResponse<PromoCode>>('/promos', data);
}

export function update(id: number, data: Partial<PromoCode>) {
  return put<ApiResponse<PromoCode>>(`/promos/${id}`, data);
}

export function remove(id: number) {
  return del<ApiResponse<null>>(`/promos/${id}`);
}

export function validate(data: ValidatePromoData) {
  return post<ApiResponse<{ valid: boolean; discount: number; discountType: string; message: string }>>(
    '/promos/validate',
    data
  );
}

export function getByCode(code: string) {
  return get<ApiResponse<PromoCode>>(`/promos/${code}`);
}
