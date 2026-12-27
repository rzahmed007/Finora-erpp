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
      'bg-[#1B4720] text-white hover:bg-[#143719] focus-visible:ring-2 focus-visible:ring-[#1B4720]/30',
    secondary:
      'bg-[#F2F7F3] text-[#1B4720] hover:bg-[#EAF1EB] border border-[#1B4720]/15',
    outline:
      'bg-white text-[#111111] border border-[#E5E7E5] hover:bg-[#F7F8F7]',
    ghost: 'bg-transparent text-[#333333] hover:bg-[#F7F8F7]',
    danger:
      'bg-[#D14343] text-white hover:bg-[#B83232] focus-visible:ring-2 focus-visible:ring-[#D14343]/30',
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
