import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

type CardPadding = 'none' | 'sm' | 'md' | 'lg';

interface CardProps {
  padding?: CardPadding;
  hover?: boolean;
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
}

const paddingClasses: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-3',
  md: 'p-4',
  lg: 'p-6',
};

export function Card({
  padding = 'md',
  hover = false,
  onClick,
  className = '',
  children,
}: CardProps) {
  const prefersReducedMotion = useReducedMotion();

  const baseClasses = `bg-[var(--color-surface-raised)] rounded-[var(--radius-md)] border border-[var(--color-border)] ${paddingClasses[padding]} ${
    hover ? 'cursor-pointer shadow-[var(--shadow-sm)]' : 'shadow-[var(--shadow-sm)]'
  } ${className}`;

  const motionProps =
    hover && !prefersReducedMotion
      ? {
          whileHover: { y: -4, boxShadow: 'var(--shadow-lg)' },
        }
      : {};

  return (
    <motion.div
      className={baseClasses}
      onClick={onClick}
      {...motionProps}
    >
      {children}
    </motion.div>
  );
}