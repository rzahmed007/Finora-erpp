import { useContext } from 'react';
import { RelativesContext } from '../context/RelativesContext';

export function useRelatives() {
  const ctx = useContext(RelativesContext);
  if (!ctx) {
    throw new Error('useRelatives must be used within a RelativesProvider');
  }
  return ctx;
}
