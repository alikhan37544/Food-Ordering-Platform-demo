import { put } from './client';
import type { ApiResponse, User } from '../types';

export interface UpdateProfileInput {
  readonly name?: string;
  readonly phone?: string;
  readonly birthday?: string;
  readonly marketing_opt_in?: boolean;
}

export function updateProfile(data: UpdateProfileInput) {
  return put<ApiResponse<User>>('/users/me/profile', data);
}
