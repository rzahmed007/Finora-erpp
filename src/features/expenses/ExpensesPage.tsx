import React from 'react';
import { TransactionLedgerView } from '../../components/transactions/TransactionLedgerView';
import { useHomeFinance } from '../../hooks/useHomeFinance';

export const ExpensesPage: React.FC = () => {
  const { activeModule } = useHomeFinance();
  const isHome = activeModule === 'home';

  return (
    <TransactionLedgerView
      type="expense"
      title={isHome ? 'Home Expenses' : 'Personal Expenses'}
      subtitle={
        isHome
          ? 'Track where your household money is being spent.'
          : 'Track where your personal money is being spent.'
      }
      addButtonLabel="Add Expense"
      categoryColumnLabel="Category"
      nameColumnLabel="Expense Name"
      summaryTotalLabel="Total Expenses This Month"
      summaryTopLabel="Highest Spending Category"
      summaryCountLabel="Number of Expense Transactions"
    />
  );
};
