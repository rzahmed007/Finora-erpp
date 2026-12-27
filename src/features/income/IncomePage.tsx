import React from 'react';
import { TransactionLedgerView } from '../../components/transactions/TransactionLedgerView';

export const IncomePage: React.FC = () => {
  return (
    <TransactionLedgerView
      type="income"
      title="Home Income"
      subtitle="Track and manage all household income sources."
      addButtonLabel="Add Income"
      categoryColumnLabel="Income Source"
      nameColumnLabel="Description"
      summaryTotalLabel="Total Income This Month"
      summaryTopLabel="Highest Income Source"
      summaryCountLabel="Number of Income Transactions"
    />
  );
};
