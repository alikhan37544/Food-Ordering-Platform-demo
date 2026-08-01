import { get, post } from './client';
import type { ApiResponse, Review } from '../types';

export interface ReviewListParams {
  page?: number;
  limit?: number;
}

export interface CreateReviewData {
  rating: number;
  comment?: string;
}

export function list(businessId: number, params?: ReviewListParams) {
  return get<ApiResponse<Review[]>>(
    `/businesses/${businessId}/reviews`,
    params as Record<string, unknown>
  );
}

export function create(orderId: number, data: CreateReviewData) {
  return post<ApiResponse<Review>>(`/orders/${orderId}/reviews`, data);
}

export function getStats(businessId: number) {
  return get<ApiResponse<{ average_rating: number; total_reviews: number; distribution: Record<number, number> }>>(
    `/businesses/${businessId}/reviews/stats`
  );
}
