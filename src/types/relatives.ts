export type RelativeTransactionType =
  | 'money_received'
  | 'money_given'
  | 'repayment_received'
  | 'repayment_made';

export type RelativePaymentStatus = 'completed' | 'pending' | 'partial';

export interface Relative {
  id: string;
  userId: string;
  name: string;
  phone: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface RelativeTransaction {
  id: string;
  userId: string;
  relativeId: string;
  transactionType: RelativeTransactionType;
  amount: number;
  transactionDate: string; // YYYY-MM-DD
  description: string;
  paymentStatus: RelativePaymentStatus;
  ledgerTransactionId?: string | null;
  createdAt: string;
}

export interface RelativeSummary {
  relative: Relative;
  totalReceived: number;
  totalGiven: number;
  totalRepaid: number;
  totalRepaidByRelative: number;
  totalRepaidByMe: number;
  pendingAmount: number; // Remaining amount they owe me (given - repayment_received)
  overallBalance: number; // Positive = they owe me, Negative = I owe them
  transactionCount: number;
}

export interface RelativesOverviewSummary {
  totalReceived: number;
  totalGiven: number;
  totalOutstanding: number;
  recentTransactions: RelativeTransaction[];
}
