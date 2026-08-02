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

export function list(params?: ReviewListParams) {
  return get<ApiResponse<Review[]>>(
    '/reviews',
    params as Record<string, unknown>
  );
}

export function create(orderId: number, data: CreateReviewData) {
  return post<ApiResponse<Review>>(`/reviews/${orderId}/review`, data);
}

export function getStats() {
  return get<ApiResponse<{ average_rating: number; total_reviews: number; distribution: Record<number, number> }>>(
    '/reviews/stats'
  );
}
