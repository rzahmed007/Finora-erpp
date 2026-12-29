import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      <div className="w-12 h-12 rounded-[12px] bg-[#F5F5F5] border border-[#EAEAEA] flex items-center justify-center text-[#666666] mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#252323]">{title}</h3>
      <p className="mt-1 text-xs text-[#666666] max-w-xs">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
