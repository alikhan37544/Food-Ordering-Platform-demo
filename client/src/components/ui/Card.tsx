import React from 'react';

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
  return (
    <div
      className={`bg-white rounded-xl border border-gray-200 ${paddingClasses[padding]} ${
        hover ? 'hover:shadow-md hover:border-gray-300 transition-shadow cursor-pointer' : 'shadow-sm'
      } ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
