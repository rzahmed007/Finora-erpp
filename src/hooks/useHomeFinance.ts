import { useContext } from 'react';
import { HomeFinanceContext } from '../context/HomeFinanceContext';

export function useHomeFinance() {
  const ctx = useContext(HomeFinanceContext);
  if (!ctx) {
    throw new Error('useHomeFinance must be used within HomeFinanceProvider');
  }
  return ctx;
}
