import { get, put, post } from './client';
import type { ApiResponse, Business, User, AuditLog } from '../types';

export function getDashboard() {
  return get<ApiResponse<{
    total_businesses: number;
    total_orders: number;
    total_revenue: number;
    active_users: number;
    orders_today: number;
    recent_businesses: Business[];
  }>>('/admin/dashboard');
}

export function getBusinesses() {
  return get<ApiResponse<Business[]>>('/admin/businesses');
}

export function getBusiness(id: number) {
  return get<ApiResponse<Business>>(`/admin/businesses/${id}`);
}

export function updateWhiteLabel(id: number, data: {
  logo_url?: string;
  primary_color?: string;
  secondary_color?: string;
  domain_name?: string;
}) {
  return put<ApiResponse<Business>>(`/admin/businesses/${id}/whitelabel`, data);
}

export function suspendBusiness(id: number) {
  return put<ApiResponse<Business>>(`/admin/businesses/${id}/suspend`);
}

export function reactivateBusiness(id: number) {
  return put<ApiResponse<Business>>(`/admin/businesses/${id}/reactivate`);
}

export function getAnalytics() {
  return get<ApiResponse<Record<string, unknown>>>('/admin/analytics');
}

export function getAuditLogs(params?: Record<string, unknown>) {
  return get<ApiResponse<AuditLog[]>>('/admin/audit-logs', params);
}

export function getUsers() {
  return get<ApiResponse<User[]>>('/admin/users');
}

export function updateUserRole(id: number, role: string) {
  return put<ApiResponse<User>>(`/admin/users/${id}/role`, { role });
}

export function suspendUser(id: number) {
  return put<ApiResponse<User>>(`/admin/users/${id}/suspend`);
}
