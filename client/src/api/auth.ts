import { post, get, put } from './client';
import type { ApiResponse, User } from '../types';

export interface LoginData {
  email: string;
  password: string;
}

export interface RegisterData {
  email: string;
  password: string;
  name: string;
  phone?: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export function login(data: LoginData) {
  return post<ApiResponse<AuthResponse>>('/auth/login', data);
}

export function register(data: RegisterData) {
  return post<ApiResponse<AuthResponse>>('/auth/register', data);
}

export function refresh() {
  return post<ApiResponse<{ token: string }>>('/auth/refresh');
}

export function getMe() {
  return get<ApiResponse<User>>('/auth/me');
}

export function loginAsGuest() {
  return post<ApiResponse<AuthResponse>>('/auth/guest');
}

export function loginWithGoogle(data: { credential: string }) {
  return post<ApiResponse<AuthResponse>>('/auth/google', data);
}

export function loginWithApple(data: { identityToken: string }) {
  return post<ApiResponse<AuthResponse>>('/auth/apple', data);
}

export function changePassword(data: {
  currentPassword: string;
  newPassword: string;
}) {
  return post<ApiResponse<null>>('/auth/change-password', data);
}
