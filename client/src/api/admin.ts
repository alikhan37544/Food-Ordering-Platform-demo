import { get, post, put } from './client';
import type { ApiResponse, User, AuditLog, Business } from '../types';

export function getDashboard() {
  return get<ApiResponse<{
    total_businesses: number;
    total_orders: number;
    total_revenue: number;
    active_users: number;
    orders_today: number;
    recent_businesses: { id: number; name: string; slug: string; is_active: boolean; created_at: string }[];
  }>>('/admin/dashboard');
}

export function getAnalytics() {
  return get<ApiResponse<Record<string, unknown>>>('/admin/analytics');
}

export function getAuditLogs(params?: Record<string, unknown>) {
  return get<ApiResponse<AuditLog[]>>('/admin/audit-logs', params);
}

export function getUsers() {
  return get<ApiResponse<User[]>>('/users/me/admin/users');
}

export function updateUserRole(id: number, role: string) {
  return put<ApiResponse<User>>(`/users/me/admin/users/${id}/role`, { role });
}

export function suspendUser(id: number) {
  return put<ApiResponse<User>>(`/users/me/admin/users/${id}/suspend`);
}

export function getBusinesses() {
  return get<ApiResponse<Business[]>>('/admin/businesses');
}

export function getBusiness(id: number) {
  return get<ApiResponse<Business>>(`/admin/businesses/${id}`);
}

export function createBusiness(data: Partial<Business>) {
  return post<ApiResponse<Business>>('/admin/businesses', data);
}

export function suspendBusiness(id: number) {
  return put<ApiResponse<Business>>(`/admin/businesses/${id}/suspend`);
}

export function reactivateBusiness(id: number) {
  return put<ApiResponse<Business>>(`/admin/businesses/${id}/reactivate`);
}

export function updateWhiteLabel(id: number, data: Partial<Business>) {
  return put<ApiResponse<Business>>(`/admin/businesses/${id}/white-label`, data);
}