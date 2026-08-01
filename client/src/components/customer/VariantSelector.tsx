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
      <label className="block text-sm font-medium text-gray-700">Select Variant</label>
      <div className="flex flex-wrap gap-2">
        {variants.map((v) => (
          <button
            key={v.id}
            onClick={() => onChange(v)}
            className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors ${
              selectedId === v.id
                ? 'border-[--color-primary] bg-[--color-primary] text-white'
                : 'border-gray-200 bg-white text-gray-700 hover:border-gray-300'
            }`}
          >
            {v.name}
            <span className={`ml-1 text-xs ${selectedId === v.id ? 'text-white/70' : 'text-gray-400'}`}>
              +${v.price.toFixed(2)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
