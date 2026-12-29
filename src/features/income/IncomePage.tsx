import React from 'react';
import { TransactionLedgerView } from '../../components/transactions/TransactionLedgerView';
import { useHomeFinance } from '../../hooks/useHomeFinance';

export const IncomePage: React.FC = () => {
  const { activeModule } = useHomeFinance();
  const isHome = activeModule === 'home';

  return (
    <TransactionLedgerView
      type="income"
      title={isHome ? 'Home Income' : 'Personal Income'}
      subtitle={
        isHome
          ? 'Track and manage all household income sources.'
          : 'Track and manage all personal income sources.'
      }
      addButtonLabel="Add Income"
      categoryColumnLabel="Income Source"
      nameColumnLabel="Description"
      summaryTotalLabel="Total Income This Month"
      summaryTopLabel="Highest Income Source"
      summaryCountLabel="Number of Income Transactions"
    />
  );
};
