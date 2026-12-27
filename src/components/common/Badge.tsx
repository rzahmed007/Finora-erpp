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
    income: 'bg-[#F2F7F3] text-[#1B4720] border-[#1B4720]/15',
    expense: 'bg-[#FDF2F2] text-[#D14343] border-[#D14343]/15',
    neutral: 'bg-[#F7F8F7] text-[#333333] border-[#E5E7E5]',
    warning: 'bg-[#FEF8EC] text-[#D99B35] border-[#D99B35]/20',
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
