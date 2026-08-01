import React from 'react';
import { Link } from 'react-router-dom';
import { Spinner } from './Spinner';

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
    'bg-[--color-primary] hover:bg-[--color-primary-hover] text-white shadow-sm',
  secondary:
    'bg-[--color-secondary] hover:bg-[--color-secondary-hover] text-white shadow-sm',
  outline:
    'border-2 border-[--color-primary] text-[--color-primary] hover:bg-[--color-primary] hover:text-white',
  ghost: 'text-gray-600 hover:bg-gray-100',
  danger: 'bg-red-600 hover:bg-red-700 text-white shadow-sm',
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
  const baseClasses =
    'inline-flex items-center justify-center font-medium rounded-lg transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[--color-primary] disabled:opacity-50 disabled:cursor-not-allowed';

  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${className}`;

  if (Component && to) {
    return (
      <Component to={to} className={classes} style={style}>
        {loading && <Spinner size="sm" className="mr-2" />}
        {children}
      </Component>
    );
  }

  return (
    <button type={type} onClick={onClick} disabled={disabled || loading} className={classes} style={style}>
      {loading && <Spinner size="sm" className="mr-2" />}
      {children}
    </button>
  );
}
