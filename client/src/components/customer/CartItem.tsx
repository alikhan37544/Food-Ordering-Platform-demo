import React from 'react';
import type { CartItemData } from '../../contexts/CartContext';

interface CartItemProps {
  item: CartItemData;
  index: number;
  onUpdateQuantity: (index: number, qty: number) => void;
  onRemove: (index: number) => void;
}

export function CartItem({ item, index, onUpdateQuantity, onRemove }: CartItemProps) {
  const extrasTotal = item.extras.reduce((s, e) => s + e.price, 0);
  const lineTotal = (item.unitPrice + extrasTotal) * item.quantity;

  return (
    <div className="flex gap-3 py-4 border-b border-[var(--color-border)] last:border-0">
      {/* Image placeholder */}
      <div
        className="w-16 h-16 rounded-lg flex items-center justify-center text-xl flex-shrink-0"
        style={{ backgroundColor: 'var(--color-primary)' + '15' }}
      >
        🍽️
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between">
          <div>
            <h4 className="font-medium text-sm text-[var(--color-text-primary)]">{item.productName}</h4>
            {item.variantName && (
              <p className="text-xs text-[var(--color-text-secondary)]">{item.variantName}</p>
            )}
            {item.extras.length > 0 && (
              <p className="text-xs text-[var(--color-text-muted)]">
                {item.extras.map((e) => e.name).join(', ')}
              </p>
            )}
            {item.specialInstructions && (
              <p className="text-xs text-[var(--color-text-muted)] italic mt-0.5">
                Note: {item.specialInstructions}
              </p>
            )}
          </div>
          <button
            onClick={() => onRemove(index)}
            className="p-1 text-[var(--color-text-muted)] hover:text-[var(--color-error)] text-sm"
          >
            ✕
          </button>
        </div>

        <div className="flex items-center justify-between mt-2">
          <div className="flex items-center border border-[var(--color-border)] rounded-lg">
            <button
              onClick={() => onUpdateQuantity(index, item.quantity - 1)}
              className="px-2 py-1 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              −
            </button>
            <span className="px-3 py-1 text-sm font-medium">{item.quantity}</span>
            <button
              onClick={() => onUpdateQuantity(index, item.quantity + 1)}
              className="px-2 py-1 text-sm text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              +
            </button>
          </div>
          <span className="font-semibold text-sm text-[var(--color-text-primary)]">
            £{lineTotal.toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
