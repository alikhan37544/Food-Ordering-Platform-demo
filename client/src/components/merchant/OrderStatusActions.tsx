import React from 'react';
import type { OrderStatus } from '../../types';
import { Button } from '../ui/Button';

const STATUS_TRANSITIONS: Record<OrderStatus, { next: OrderStatus | null; label: string; variant: 'primary' | 'secondary' | 'danger' }[]> = {
  pending: [
    { next: 'accepted', label: 'Accept', variant: 'primary' },
    { next: 'cancelled', label: 'Reject', variant: 'danger' },
  ],
  accepted: [
    { next: 'preparing', label: 'Start Preparing', variant: 'primary' },
    { next: 'cancelled', label: 'Cancel', variant: 'danger' },
  ],
  preparing: [
    { next: 'ready', label: 'Mark Ready', variant: 'primary' },
    { next: 'cancelled', label: 'Cancel', variant: 'danger' },
  ],
  ready: [
    { next: 'out_for_delivery', label: 'Out for Delivery', variant: 'primary' },
    { next: 'cancelled', label: 'Cancel', variant: 'danger' },
  ],
  out_for_delivery: [
    { next: 'delivered', label: 'Mark Delivered', variant: 'primary' },
  ],
  delivered: [
    { next: 'completed', label: 'Complete Order', variant: 'primary' },
  ],
  completed: [],
  cancelled: [],
  refunded: [],
};

interface OrderStatusActionsProps {
  currentStatus: OrderStatus;
  onUpdateStatus: (newStatus: OrderStatus) => void;
  loading?: boolean;
  className?: string;
}

export function OrderStatusActions({
  currentStatus,
  onUpdateStatus,
  loading = false,
  className = '',
}: OrderStatusActionsProps) {
  const availableActions = STATUS_TRANSITIONS[currentStatus] ?? [];

  if (availableActions.length === 0) return null;

  return (
    <div className={`flex gap-2 ${className}`}>
      {availableActions.map((action) => (
        <Button
          key={action.next ?? action.label}
          variant={action.variant === 'primary' ? 'primary' : action.variant === 'danger' ? 'danger' : 'secondary'}
          size="sm"
          onClick={() => action.next && onUpdateStatus(action.next)}
          loading={loading}
        >
          {action.label}
        </Button>
      ))}
    </div>
  );
}
