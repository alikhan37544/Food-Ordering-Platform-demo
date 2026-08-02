import { get, patch } from './client';
import type { ApiResponse, Notification } from '../types';

export interface NotificationListParams {
  page?: number;
  limit?: number;
}

export function list(params?: NotificationListParams) {
  return get<ApiResponse<Notification[]>>('/notifications', params as Record<string, unknown>);
}

export function markRead(id: number) {
  return patch<ApiResponse<null>>(`/notifications/${id}/read`);
}

export function markAllRead() {
  return patch<ApiResponse<null>>('/notifications/read-all');
}

export function unreadCount() {
  return get<ApiResponse<{ count: number }>>('/notifications/unread-count');
}
