import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps {
  variant?: 'income' | 'expense' | 'neutral' | 'warning';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  children,
  className,
}) => {
  const variants = {
    income: 'bg-[#F1F8F4] text-[#1E7E45] border-[#1E7E45]/15',
    expense: 'bg-[#FDF2F2] text-[#C93B3B] border-[#C93B3B]/15',
    neutral: 'bg-[#F5F5F5] text-[#252323] border-[#EAEAEA]',
    warning: 'bg-[#FEF8EC] text-[#B87D1E] border-[#B87D1E]/20',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-[10px] text-xs font-medium border',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  );
};
