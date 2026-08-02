import React from 'react';
import type { OrderStatus } from '../../types';

const STATUS_STEPS: { status: OrderStatus; label: string; icon: string }[] = [
  { status: 'pending', label: 'Order Placed', icon: '📝' },
  { status: 'accepted', label: 'Accepted', icon: '✅' },
  { status: 'preparing', label: 'Preparing', icon: '👨‍🍳' },
  { status: 'ready', label: 'Ready', icon: '📦' },
  { status: 'out_for_delivery', label: 'Out for Delivery', icon: '🚚' },
  { status: 'delivered', label: 'Delivered', icon: '📍' },
  { status: 'completed', label: 'Completed', icon: '🎉' },
];

interface OrderTimelineProps {
  currentStatus: OrderStatus;
  timestamps?: Record<string, string>;
}

export function OrderTimeline({ currentStatus, timestamps }: OrderTimelineProps) {
  const currentIdx = STATUS_STEPS.findIndex((s) => s.status === currentStatus);

  return (
    <div className="relative">
      {STATUS_STEPS.map((step, i) => {
        const isCompleted = i <= currentIdx;
        const isCurrent = i === currentIdx;
        const isCancelled = currentStatus === 'cancelled';

        return (
          <div key={step.status} className="flex gap-4 pb-6 relative">
            {/* Vertical line */}
            {i < STATUS_STEPS.length - 1 && (
              <div
                className={`absolute left-[19px] top-10 w-0.5 h-full ${
                  isCompleted && !isCancelled ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-border)]'
                }`}
              />
            )}

            {/* Step circle */}
            <div
              className={`relative z-10 flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                isCompleted && !isCancelled
                  ? 'bg-[var(--color-primary)] text-white'
                  : 'bg-[var(--color-border)] text-[var(--color-text-muted)]'
              } ${isCurrent ? 'ring-4 ring-[var(--color-primary)]/20' : ''}`}
            >
              {step.icon}
            </div>

            {/* Step content */}
            <div className="flex-1 pt-1">
              <p
                className={`text-sm font-medium ${
                  isCompleted && !isCancelled ? 'text-[var(--color-text-primary)]' : 'text-[var(--color-text-muted)]'
                }`}
              >
                {step.label}
              </p>
              {timestamps?.[step.status] && (
                <p className="text-xs text-[var(--color-text-muted)] mt-0.5">
                  {new Date(timestamps[step.status]!).toLocaleTimeString()}
                </p>
              )}
            </div>
          </div>
        );
      })}

      {currentStatus === 'cancelled' && (
        <div className="flex gap-4 pb-6">
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[var(--color-error)]/10 text-[var(--color-error)] flex items-center justify-center text-lg">
            ❌
          </div>
          <div className="flex-1 pt-1">
            <p className="text-sm font-medium text-[var(--color-error)]">Cancelled</p>
          </div>
        </div>
      )}
    </div>
  );
}
