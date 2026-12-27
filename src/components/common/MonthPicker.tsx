import { format, parseISO } from 'date-fns';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn';

interface MonthPickerProps {
  value: string; // 'YYYY-MM' or ''
  onChange: (value: string) => void;
  allowClear?: boolean;
  placeholder?: string;
  className?: string;
}

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const MonthPicker: React.FC<MonthPickerProps> = ({
  value,
  onChange,
  allowClear = false,
  placeholder = 'All Months',
  className,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const initialYear = value
    ? Number(value.slice(0, 4))
    : new Date().getFullYear();
  const [viewYear, setViewYear] = useState(initialYear);

  useEffect(() => {
    if (value) {
      setViewYear(Number(value.slice(0, 4)));
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const displayLabel = value
    ? format(parseISO(`${value}-01`), 'MMMM yyyy')
    : placeholder;

  const handleSelectMonth = (monthIndex: number) => {
    const mm = String(monthIndex + 1).padStart(2, '0');
    onChange(`${viewYear}-${mm}`);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={cn(
          'h-10 px-3.5 bg-white border rounded-[10px] inline-flex items-center gap-2.5 text-sm font-medium transition-colors',
          isOpen
            ? 'border-[#1B4720] ring-2 ring-[#1B4720]/15 text-[#111111]'
            : 'border-[#E5E7E5] text-[#111111] hover:bg-[#F7F8F7]'
        )}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <Calendar className="w-4 h-4 text-[#1B4720] shrink-0" />
        <span className="whitespace-nowrap">{displayLabel}</span>
        <ChevronDown
          className={cn(
            'w-3.5 h-3.5 text-[#777777] transition-transform',
            isOpen && 'rotate-180'
          )}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E5E7E5] rounded-[12px] shadow-[0_10px_25px_-5px_rgba(17,17,17,0.12)] p-3 z-50">
          {/* Year Header */}
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-[#EFEFEF]">
            <button
              type="button"
              onClick={() => setViewYear((y) => y - 1)}
              className="p-1.5 text-[#333333] hover:bg-[#F7F8F7] rounded-[8px] transition-colors"
              aria-label="Previous year"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-[#111111]">
              {viewYear}
            </span>
            <button
              type="button"
              onClick={() => setViewYear((y) => y + 1)}
              className="p-1.5 text-[#333333] hover:bg-[#F7F8F7] rounded-[8px] transition-colors"
              aria-label="Next year"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* 12-Month Grid */}
          <div className="grid grid-cols-3 gap-1.5">
            {MONTHS.map((m, idx) => {
              const mm = String(idx + 1).padStart(2, '0');
              const key = `${viewYear}-${mm}`;
              const isSelected = value === key;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => handleSelectMonth(idx)}
                  className={cn(
                    'py-2 text-xs font-medium rounded-[8px] transition-colors',
                    isSelected
                      ? 'bg-[#1B4720] text-white'
                      : 'text-[#333333] hover:bg-[#F7F8F7] hover:text-[#111111]'
                  )}
                >
                  {m}
                </button>
              );
            })}
          </div>

          {allowClear && value && (
            <div className="mt-2.5 pt-2 border-t border-[#EFEFEF]">
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setIsOpen(false);
                }}
                className="w-full py-1.5 text-xs font-medium text-[#777777] hover:text-[#111111] hover:bg-[#F7F8F7] rounded-[8px] transition-colors"
              >
                Show All Months
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
