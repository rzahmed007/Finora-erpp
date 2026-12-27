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
      <div className="w-12 h-12 rounded-[12px] bg-[#F7F8F7] border border-[#E5E7E5] flex items-center justify-center text-[#777777] mb-3">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-[#111111]">{title}</h3>
      <p className="mt-1 text-xs text-[#777777] max-w-xs">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
};
