import React from 'react';
import type { ProductExtra } from '../../types';

interface ExtrasSelectorProps {
  extras: readonly ProductExtra[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
}

export function ExtrasSelector({ extras, selectedIds, onChange }: ExtrasSelectorProps) {
  const required = extras.filter((e) => e.is_required);
  const optional = extras.filter((e) => !e.is_required);

  const toggleExtra = (id: number, isRequired: boolean) => {
    if (isRequired) {
      // Radio-like behavior for required extras
      onChange([id]);
    } else {
      // Checkbox behavior for optional extras
      const next = selectedIds.includes(id)
        ? selectedIds.filter((x) => x !== id)
        : [...selectedIds, id];
      onChange(next);
    }
  };

  return (
    <div className="space-y-4">
      {required.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">
            Required Extras <span className="text-[var(--color-error)]">*</span>
          </label>
          <div className="space-y-2">
            {required.map((e) => (
              <label
                key={e.id}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                  selectedIds.includes(e.id)
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                    : 'border-[var(--color-border)] hover:border-[var(--color-border-hover)]'
                }`}
              >
                <input
                  type="radio"
                  name="required-extra"
                  checked={selectedIds.includes(e.id)}
                  onChange={() => toggleExtra(e.id, true)}
                  className="text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                />
                <span className="flex-1 text-sm text-[var(--color-text-primary)]">{e.name}</span>
                <span className="text-sm text-[var(--color-primary)] font-medium">
                  +£{Number(e.price).toFixed(2)}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {optional.length > 0 && (
        <div>
          <label className="block text-sm font-medium text-[var(--color-text-primary)] mb-2">Optional Extras</label>
          <div className="space-y-2">
            {optional.map((e) => (
              <label
                key={e.id}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg border cursor-pointer transition-colors ${
                  selectedIds.includes(e.id)
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/5'
                    : 'border-[var(--color-border)] hover:border-[var(--color-border-hover)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedIds.includes(e.id)}
                  onChange={() => toggleExtra(e.id, false)}
                  className="rounded text-[var(--color-primary)] focus:ring-[var(--color-primary)]"
                />
                <span className="flex-1 text-sm text-[var(--color-text-primary)]">{e.name}</span>
                <span className="text-sm text-[var(--color-primary)] font-medium">
                  +£{Number(e.price).toFixed(2)}
                </span>
              </label>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
