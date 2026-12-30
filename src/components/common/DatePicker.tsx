import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  isToday,
  parseISO,
  startOfMonth,
  startOfWeek,
  subDays,
  subMonths,
} from 'date-fns';
import { Calendar, ChevronLeft, ChevronRight } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { cn } from '../../utils/cn';

interface DatePickerProps {
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  align?: 'left' | 'right';
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export const DatePicker: React.FC<DatePickerProps> = ({
  value,
  onChange,
  placeholder = 'Select date',
  className,
  align = 'left',
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedDate = value ? parseISO(value) : null;
  const isValidDate =
    selectedDate !== null && !Number.isNaN(selectedDate.getTime());

  const [viewMonth, setViewMonth] = useState<Date>(() =>
    isValidDate ? startOfMonth(selectedDate!) : startOfMonth(new Date())
  );

  useEffect(() => {
    if (isValidDate) {
      setViewMonth(startOfMonth(selectedDate!));
    }
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const calendarStart = startOfWeek(monthStart, { weekStartsOn: 0 });
  const calendarEnd = endOfWeek(monthEnd, { weekStartsOn: 0 });
  const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

  const handleSelect = (day: Date) => {
    onChange(format(day, 'yyyy-MM-dd'));
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          'w-full h-10 px-3 text-sm bg-white border rounded-[10px] flex items-center justify-between gap-2 transition-all text-left',
          open
            ? 'border-[#252323] ring-2 ring-[#252323]/15'
            : 'border-[#EAEAEA] hover:border-[#CCCCCC]'
        )}
      >
        <span className={isValidDate ? 'text-[#252323] font-medium' : 'text-[#999999]'}>
          {isValidDate ? format(selectedDate!, 'dd MMM yyyy') : placeholder}
        </span>
        <Calendar className="w-4 h-4 text-[#666666] shrink-0" />
      </button>

      {open && (
        <div
          className={cn(
            'absolute z-50 mt-2 w-[296px] max-w-[calc(100vw-2rem)] bg-white border border-[#EAEAEA] rounded-[16px] shadow-[0_16px_40px_rgba(37,35,35,0.14)] p-3.5',
            align === 'right' ? 'right-0' : 'left-0'
          )}
        >
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-3">
            <button
              type="button"
              onClick={() => setViewMonth((m) => subMonths(m, 1))}
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#666666] hover:bg-[#F5F5F5] hover:text-[#252323] transition-colors"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm font-semibold text-[#252323]">
              {format(viewMonth, 'MMMM yyyy')}
            </span>
            <button
              type="button"
              onClick={() => setViewMonth((m) => addMonths(m, 1))}
              className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#666666] hover:bg-[#F5F5F5] hover:text-[#252323] transition-colors"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-1.5">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="h-7 flex items-center justify-center text-[11px] font-medium text-[#888888]"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((day) => {
              const inMonth = isSameMonth(day, viewMonth);
              const selected = isValidDate && isSameDay(day, selectedDate!);
              const today = isToday(day);

              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => handleSelect(day)}
                  className={cn(
                    'h-8 w-full rounded-[8px] text-xs font-medium flex items-center justify-center transition-all',
                    selected
                      ? 'bg-[#252323] text-white shadow-sm font-semibold'
                      : inMonth
                        ? 'text-[#252323] hover:bg-[#F5F5F5]'
                        : 'text-[#BBBBBB] hover:bg-[#F9F9F9]',
                    !selected && today && 'ring-1 ring-[#252323]/30 font-semibold'
                  )}
                >
                  {format(day, 'd')}
                </button>
              );
            })}
          </div>

          {/* Quick Presets */}
          <div className="mt-3 pt-2.5 border-t border-[#F0F0F0] flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => handleSelect(subDays(new Date(), 1))}
              className="px-2.5 py-1 text-xs font-medium text-[#666666] hover:text-[#252323] hover:bg-[#F5F5F5] rounded-[7px] transition-colors"
            >
              Yesterday
            </button>
            <button
              type="button"
              onClick={() => handleSelect(new Date())}
              className="px-2.5 py-1 text-xs font-semibold text-[#252323] bg-[#F5F5F5] hover:bg-[#EAEAEA] rounded-[7px] transition-colors"
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
