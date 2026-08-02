import { post } from './client';
import type { ApiResponse } from '../types';

export function createPaymentIntent(orderId: number, amount: number) {
  return post<ApiResponse<{ clientSecret: string; paymentIntentId: string }>>(
    '/stripe/create-payment-intent',
    { orderId, amount, currency: 'gbp' }
  );
}
