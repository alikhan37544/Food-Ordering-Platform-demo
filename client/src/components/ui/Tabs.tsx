import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface Tab {
  key: string;
  label: string;
}

interface TabsProps {
  tabs: Tab[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

export function Tabs({ tabs, activeKey, onChange, className = '' }: TabsProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className={`flex border-b border-[var(--color-border)] ${className}`}
    >
      {tabs.map((tab) => {
        const isActive = activeKey === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onChange(tab.key)}
            className={`relative px-4 py-2.5 text-sm font-medium transition-colors border-b-2 -mb-px whitespace-nowrap ${
              isActive
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-hover)]'
            }`}
          >
            {tab.label}
            {isActive && !prefersReducedMotion && (
              <motion.span
                layoutId="tab-active-indicator"
                className="absolute inset-x-0 -bottom-px h-0.5 bg-[var(--color-primary)]"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}