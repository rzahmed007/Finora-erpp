import React from 'react';
import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...props
}) => {
  const variants = {
    primary:
      'bg-[#252323] text-white hover:bg-[#383535] focus-visible:ring-2 focus-visible:ring-[#252323]/25',
    secondary:
      'bg-white text-[#252323] hover:bg-[#F5F5F5] border border-[#EAEAEA]',
    outline:
      'bg-white text-[#252323] border border-[#EAEAEA] hover:bg-[#F5F5F5]',
    ghost: 'bg-transparent text-[#252323] hover:bg-[#F5F5F5]',
    danger:
      'bg-[#C93B3B] text-white hover:bg-[#B23030] focus-visible:ring-2 focus-visible:ring-[#C93B3B]/30',
  };

  const sizes = {
    sm: 'h-8 px-3 text-xs font-medium rounded-[10px]',
    md: 'h-10 px-4 text-sm font-medium rounded-[10px]',
    lg: 'h-11 px-5 text-sm font-medium rounded-[12px]',
  };

  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-50 disabled:pointer-events-none',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};
