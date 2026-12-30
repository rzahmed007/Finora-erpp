import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from '../hooks/useAuth';
import { useHomeFinance } from '../hooks/useHomeFinance';
import { relativesService } from '../services/supabase/relativesService';
import type {
  Relative,
  RelativePaymentStatus,
  RelativesOverviewSummary,
  RelativeSummary,
  RelativeTransaction,
  RelativeTransactionType,
} from '../types/relatives';

interface RelativesContextValue {
  relatives: Relative[];
  relativeTransactions: RelativeTransaction[];
  relativeSummaries: RelativeSummary[];
  overviewSummary: RelativesOverviewSummary;
  isLoading: boolean;
  addRelative: (input: {
    name: string;
    phone?: string;
    note?: string;
  }) => Promise<Relative>;
  deleteRelative: (id: string) => Promise<void>;
  addRelativeTransaction: (input: {
    relativeId: string;
    transactionType: RelativeTransactionType;
    amount: number;
    transactionDate: string;
    description?: string;
    paymentStatus?: RelativePaymentStatus;
  }) => Promise<RelativeTransaction>;
  deleteRelativeTransaction: (id: string) => Promise<void>;
  getRelativeName: (relativeId: string) => string;
  getRelativeSummary: (relativeId: string) => RelativeSummary | undefined;
  refreshRelatives: () => Promise<void>;
}

export const RelativesContext = createContext<
  RelativesContextValue | undefined
>(undefined);

export const RelativesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated } = useAuth();
  const { refreshData } = useHomeFinance();
  const { categories, addCategory, addTransaction, deleteTransaction } =
    useHomeFinance();

  const [relatives, setRelatives] = useState<Relative[]>([]);
  const [relativeTransactions, setRelativeTransactions] = useState<
    RelativeTransaction[]
  >([]);
  const [isLoading, setIsLoading] = useState(false);

  const refreshRelatives = useCallback(async () => {
    if (!isAuthenticated) {
      setRelatives([]);
      setRelativeTransactions([]);
      return;
    }
    setIsLoading(true);
    try {
      const [rels, txs] = await Promise.all([
        relativesService.getRelatives(),
        relativesService.getRelativeTransactions(),
      ]);
      setRelatives(rels);
      setRelativeTransactions(txs);
    } catch (err) {
      console.error('[Finora] Failed to load relatives:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshRelatives();
  }, [refreshRelatives]);

  const addRelative = useCallback(
    async (input: { name: string; phone?: string; note?: string }) => {
      const created = await relativesService.createRelative(input);
      setRelatives((prev) =>
        [...prev, created].sort((a, b) => a.name.localeCompare(b.name))
      );
      return created;
    },
    []
  );

  const deleteRelative = useCallback(
    async (id: string) => {
      await relativesService.deleteRelative(id);
      setRelatives((prev) => prev.filter((r) => r.id !== id));
      setRelativeTransactions((prev) =>
        prev.filter((tx) => tx.relativeId !== id)
      );
      await refreshData();
    },
    [refreshData]
  );

  const addRelativeTransaction = useCallback(
    async (input: {
      relativeId: string;
      transactionType: RelativeTransactionType;
      amount: number;
      transactionDate: string;
      description?: string;
      paymentStatus?: RelativePaymentStatus;
    }) => {
      // 1. Sync with main income/expenses & transaction history first to get ledgerTransactionId
      let ledgerTransactionId: string | null = null;
      try {
        const isIncome =
          input.transactionType === 'money_received' ||
          input.transactionType === 'repayment_received';
        const financeType = isIncome ? 'income' : 'expense';
        let relCategory = categories.find(
          (c) =>
            c.type === financeType &&
            c.name.toLowerCase() === 'relatives'
        );
        if (!relCategory) {
          relCategory = await addCategory({
            type: financeType,
            name: 'Relatives',
          });
        }
        const relativeName =
          relatives.find((r) => r.id === input.relativeId)?.name ?? 'Relative';
        const typeLabelMap: Record<RelativeTransactionType, string> = {
          money_received: 'Received from',
          money_given: 'Given to',
          repayment_received: 'Repayment from',
          repayment_made: 'Repayment to',
        };
        const autoDesc = input.description?.trim()
          ? `${typeLabelMap[input.transactionType]} ${relativeName}: ${input.description.trim()}`
          : `${typeLabelMap[input.transactionType]} ${relativeName}`;

        const ledgerTx = await addTransaction({
          transactionType: financeType,
          categoryId: relCategory.id,
          amount: input.amount,
          transactionDate: input.transactionDate,
          description: autoDesc,
        });
        ledgerTransactionId = ledgerTx.id;
      } catch (syncErr) {
        console.warn('[Finora] Failed to sync relative tx to ledger:', syncErr);
      }

      // 2. Create relative_transactions record linked to ledgerTransactionId
      const created = await relativesService.createRelativeTransaction({
        ...input,
        ledgerTransactionId,
      });
      setRelativeTransactions((prev) => [created, ...prev]);

      return created;
    },
    [categories, addCategory, addTransaction, relatives]
  );

  const deleteRelativeTransaction = useCallback(
    async (id: string) => {
      const target = relativeTransactions.find((tx) => tx.id === id);
      await relativesService.deleteRelativeTransaction(id);
      setRelativeTransactions((prev) => prev.filter((tx) => tx.id !== id));

      if (target?.ledgerTransactionId) {
        try {
          await deleteTransaction(target.ledgerTransactionId);
        } catch (syncErr) {
          console.warn(
            '[Finora] Failed to delete linked ledger transaction:',
            syncErr
          );
        }
      }
    },
    [relativeTransactions, deleteTransaction]
  );

  const getRelativeName = useCallback(
    (relativeId: string) =>
      relatives.find((r) => r.id === relativeId)?.name ?? 'Unknown',
    [relatives]
  );

  const relativeSummaries = useMemo<RelativeSummary[]>(() => {
    return relatives.map((relative) => {
      const txs = relativeTransactions.filter(
        (tx) => tx.relativeId === relative.id
      );
      let totalReceived = 0;
      let totalGiven = 0;
      let totalRepaidByRelative = 0;
      let totalRepaidByMe = 0;

      for (const tx of txs) {
        if (tx.transactionType === 'money_received') {
          totalReceived += tx.amount;
        } else if (tx.transactionType === 'money_given') {
          totalGiven += tx.amount;
        } else if (tx.transactionType === 'repayment_received') {
          totalRepaidByRelative += tx.amount;
        } else if (tx.transactionType === 'repayment_made') {
          totalRepaidByMe += tx.amount;
        }
      }

      const totalRepaid = totalRepaidByRelative + totalRepaidByMe;
      const pendingAmount = Math.max(0, totalGiven - totalRepaidByRelative);
      const overallBalance =
        totalGiven - totalRepaidByRelative - (totalReceived - totalRepaidByMe);

      return {
        relative,
        totalReceived,
        totalGiven,
        totalRepaid,
        totalRepaidByRelative,
        totalRepaidByMe,
        pendingAmount,
        overallBalance,
        transactionCount: txs.length,
      };
    });
  }, [relatives, relativeTransactions]);

  const getRelativeSummary = useCallback(
    (relativeId: string) =>
      relativeSummaries.find((s) => s.relative.id === relativeId),
    [relativeSummaries]
  );

  const overviewSummary = useMemo<RelativesOverviewSummary>(() => {
    let totalReceived = 0;
    let totalGiven = 0;
    let totalOutstanding = 0;

    for (const s of relativeSummaries) {
      totalReceived += s.totalReceived;
      totalGiven += s.totalGiven;
      totalOutstanding += s.pendingAmount;
    }

    return {
      totalReceived,
      totalGiven,
      totalOutstanding,
      recentTransactions: relativeTransactions.slice(0, 5),
    };
  }, [relativeSummaries, relativeTransactions]);

  const value = useMemo<RelativesContextValue>(
    () => ({
      relatives,
      relativeTransactions,
      relativeSummaries,
      overviewSummary,
      isLoading,
      addRelative,
      deleteRelative,
      addRelativeTransaction,
      deleteRelativeTransaction,
      getRelativeName,
      getRelativeSummary,
      refreshRelatives,
    }),
    [
      relatives,
      relativeTransactions,
      relativeSummaries,
      overviewSummary,
      isLoading,
      addRelative,
      deleteRelative,
      addRelativeTransaction,
      deleteRelativeTransaction,
      getRelativeName,
      getRelativeSummary,
      refreshRelatives,
    ]
  );

  return (
    <RelativesContext.Provider value={value}>
      {children}
    </RelativesContext.Provider>
  );
};
