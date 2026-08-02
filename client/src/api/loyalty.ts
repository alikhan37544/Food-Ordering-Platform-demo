import { get, post } from './client';
import type { ApiResponse } from '../types';

export function getBalance() {
  return get<ApiResponse<{ points: number; pending_points: number }>>('/loyalty/balance');
}

export function redeem(points: number) {
  return post<ApiResponse<{ redeemed: number; remaining: number }>>('/loyalty/redeem', {
    points,
  });
}

export function checkBirthday() {
  return get<ApiResponse<{ is_birthday: boolean; bonus_points: number }>>('/loyalty/birthday');
}

export function applyReferral(code: string) {
  return post<ApiResponse<{ points_earned: number }>>('/loyalty/referral', { code });
}
