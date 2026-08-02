import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  onClick?: (e?: React.MouseEvent) => void;
  type?: 'button' | 'submit' | 'reset';
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  as?: typeof Link;
  to?: string;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white shadow-[var(--shadow-sm)]',
  secondary:
    'bg-[var(--color-secondary)] hover:bg-[var(--color-secondary-hover)] text-white shadow-[var(--shadow-sm)]',
  outline:
    'border-2 border-[var(--color-primary)] text-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-white',
  ghost:
    'text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-alt)]',
  danger:
    'bg-[var(--color-error)] hover:bg-[var(--color-error)] text-white shadow-[var(--shadow-sm)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  onClick,
  type = 'button',
  children,
  className = '',
  style,
  as: Component,
  to,
}: ButtonProps) {
  const prefersReducedMotion = useReducedMotion();

  const baseClasses =
    'inline-flex items-center justify-center font-medium rounded-[var(--radius-md)] transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[var(--color-primary)] disabled:opacity-50 disabled:cursor-not-allowed';

  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  const motionProps = prefersReducedMotion
    ? {}
    : {
        whileTap: { scale: 0.97 },
        whileHover: { scale: 1.02 },
      };

  const content = (
    <>
      {loading && <Loader2 className="animate-spin mr-2 w-4 h-4" />}
      {children}
    </>
  );

  if (Component && to) {
    return (
      <Component to={to} className={classes} style={style}>
        {content}
      </Component>
    );
  }

  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={classes}
      style={style}
      {...motionProps}
    >
      {content}
    </motion.button>
  );
}