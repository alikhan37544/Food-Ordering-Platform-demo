import { get, post, put, del } from './client';
import type { ApiResponse, PromoCode } from '../types';

export interface ValidatePromoData {
  code: string;
  order_total: number;
}

export function list(businessId: number) {
  return get<ApiResponse<PromoCode[]>>(`/businesses/${businessId}/promos`);
}

export function create(businessId: number, data: Partial<PromoCode>) {
  return post<ApiResponse<PromoCode>>(`/businesses/${businessId}/promos`, data);
}

export function update(businessId: number, id: number, data: Partial<PromoCode>) {
  return put<ApiResponse<PromoCode>>(`/businesses/${businessId}/promos/${id}`, data);
}

export function remove(businessId: number, id: number) {
  return del<ApiResponse<null>>(`/businesses/${businessId}/promos/${id}`);
}

export function validate(businessId: number, data: ValidatePromoData) {
  return post<ApiResponse<PromoCode & { discount_amount: number }>>(
    `/businesses/${businessId}/promos/validate`,
    data
  );
}

export function getByCode(businessId: number, code: string) {
  return get<ApiResponse<PromoCode>>(`/businesses/${businessId}/promos/code/${code}`);
}
