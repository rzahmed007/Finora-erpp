import React from 'react';
import { TransactionLedgerView } from '../../components/transactions/TransactionLedgerView';

export const ExpensesPage: React.FC = () => {
  return (
    <TransactionLedgerView
      type="expense"
      title="Home Expenses"
      subtitle="Track where your household money is being spent."
      addButtonLabel="Add Expense"
      categoryColumnLabel="Category"
      nameColumnLabel="Expense Name"
      summaryTotalLabel="Total Expenses This Month"
      summaryTopLabel="Highest Spending Category"
      summaryCountLabel="Number of Expense Transactions"
    />
  );
};
