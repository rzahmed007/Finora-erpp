import React from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({
  padding = 'md',
  className,
  children,
  ...props
}) => {
  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  };

  return (
    <div
      className={cn(
        'bg-white border border-[#EAEAEA] rounded-[12px] shadow-[0_1px_2px_0_rgba(37,35,35,0.04)]',
        paddings[padding],
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
