import { format, parseISO } from 'date-fns';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatCurrency(amount: number): string {
  return inrFormatter.format(Math.round(amount));
}

export function formatDate(
  dateString: string,
  dateFormat: string = 'dd MMM yyyy'
): string {
  try {
    return format(parseISO(dateString), dateFormat);
  } catch {
    return dateString;
  }
}

export function formatMonthLabel(monthKey: string): string {
  try {
    return format(parseISO(`${monthKey}-01`), 'MMM yyyy');
  } catch {
    return monthKey;
  }
}

export function getMonthKey(dateString: string): string {
  return dateString.slice(0, 7); // YYYY-MM
}
