import React from 'react';
import type { ProductVariant } from '../../types';

interface VariantSelectorProps {
  variants: readonly ProductVariant[];
  selectedId: number | undefined;
  onChange: (variant: ProductVariant) => void;
}

export function VariantSelector({ variants, selectedId, onChange }: VariantSelectorProps) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-[var(--color-text-primary)]">Select Variant</label>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => (
          <button
            key={v.id}
            onClick={() => onChange(v)}
            className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
              selectedId === v.id
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-white'
                : 'border-[var(--color-border)] bg-[var(--color-surface-raised)] text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)]'
            }`}
          >
            {v.name}
            <span className={`ml-1 text-xs ${selectedId === v.id ? 'text-white/70' : 'text-[var(--color-text-muted)]'}`}>
              +£{Number(v.price).toFixed(2)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
