import { get, post } from './client';
import type { ApiResponse } from '../types';
import type { LoyaltyTransaction } from '../types';

export interface LoyaltyBalance {
  readonly balance: number;
  readonly pending_points?: number;
  readonly transactions: readonly LoyaltyTransaction[];
}

export function getBalance() {
  return get<ApiResponse<LoyaltyBalance>>('/loyalty/me');
}

export function redeem(points: number) {
  return post<ApiResponse<{ redeemed: number; balance: number; worth: number }>>(
    '/loyalty/me/redeem',
    { points },
  );
}

export function checkBirthday() {
  return post<ApiResponse<{ awarded: boolean; points?: number }>>('/loyalty/birthday-check');
}

export function applyReferral(code: string) {
  return post<ApiResponse<null>>(`/loyalty/referral/${code}`);
}
