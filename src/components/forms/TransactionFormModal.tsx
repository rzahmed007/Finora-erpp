import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { Plus } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import { useRelatives } from '../../hooks/useRelatives';
import type { Transaction, TransactionType } from '../../types/finance';
import type { RelativeTransactionType } from '../../types/relatives';
import { Button } from '../common/Button';
import { DatePicker } from '../common/DatePicker';
import { Modal } from '../common/Modal';

const transactionSchema = z.object({
  title: z.string().min(1, 'Please enter a transaction title').max(120, 'Title is too long'),
  amount: z
    .number({ message: 'Please enter a valid amount' })
    .positive('Amount must be greater than 0'),
  categoryId: z.string().min(1, 'Please select a category'),
  transactionDate: z.string().min(1, 'Date is required'),
  description: z.string().max(200, 'Description is too long').optional(),
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

export type TransactionModalMode = TransactionType | 'relatives';

interface TransactionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: TransactionModalMode;
  editingTransaction?: Transaction | null;
}

type ModalMode = TransactionType | 'relatives';

const RELATIVE_TX_TYPE_OPTIONS: {
  value: RelativeTransactionType;
  label: string;
}[] = [
  { value: 'money_given', label: 'Money Given' },
  { value: 'money_received', label: 'Money Received' },
  { value: 'repayment_received', label: 'Repayment Received' },
  { value: 'repayment_made', label: 'Repayment Made' },
];

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  isOpen,
  onClose,
  type,
  editingTransaction,
}) => {
  const {
    categories,
    addTransaction,
    updateTransaction,
    addCategory,
    isHomeUser,
  } = useHomeFinance();
  const { relatives, addRelative, addRelativeTransaction } = useRelatives();
  const [activeType, setActiveType] = useState<ModalMode>(type);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Relatives form state
  const [relativeId, setRelativeId] = useState('');
  const [isAddingRelative, setIsAddingRelative] = useState(false);
  const [newRelativeName, setNewRelativeName] = useState('');
  const [relativeTxType, setRelativeTxType] =
    useState<RelativeTransactionType>('money_given');
  const [relativeAmount, setRelativeAmount] = useState('');
  const [relativeDate, setRelativeDate] = useState(
    format(new Date(), 'yyyy-MM-dd')
  );
  const [relativeDescription, setRelativeDescription] = useState('');
  const [relativeError, setRelativeError] = useState<string | null>(null);
  const [isSubmittingRelative, setIsSubmittingRelative] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === activeType);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      title: '',
      amount: undefined,
      categoryId: '',
      transactionDate: format(new Date(), 'yyyy-MM-dd'),
      description: '',
    },
  });

  useEffect(() => {
    if (isOpen) {
      setActiveType(type);
      const initialCategories = categories.filter((c) => c.type === type);
      if (editingTransaction) {
        reset({
          title: editingTransaction.title || '',
          amount: editingTransaction.amount,
          categoryId: editingTransaction.categoryId,
          transactionDate: editingTransaction.transactionDate,
          description: editingTransaction.description,
        });
      } else {
        reset({
          title: '',
          amount: undefined,
          categoryId: initialCategories[0]?.id ?? '',
          transactionDate: format(new Date(), 'yyyy-MM-dd'),
          description: '',
        });
      }
      setIsAddingCategory(false);
      setNewCategoryName('');
      setRelativeId(relatives[0]?.id ?? '');
      setIsAddingRelative(relatives.length === 0);
      setNewRelativeName('');
      setRelativeTxType('money_given');
      setRelativeAmount('');
      setRelativeDate(format(new Date(), 'yyyy-MM-dd'));
      setRelativeDescription('');
      setRelativeError(null);
    }
  }, [isOpen, editingTransaction, type, relatives]);

  const handleTypeChange = (nextType: ModalMode) => {
    setActiveType(nextType);
    if (nextType !== 'relatives') {
      const nextCategories = categories.filter((c) => c.type === nextType);
      setValue('categoryId', nextCategories[0]?.id ?? '', {
        shouldValidate: true,
      });
    }
    setIsAddingCategory(false);
    setNewCategoryName('');
    setRelativeError(null);
  };

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed || activeType === 'relatives') return;
    const created = await addCategory({ type: activeType, name: trimmed });
    setValue('categoryId', created.id, { shouldValidate: true });
    setNewCategoryName('');
    setIsAddingCategory(false);
  };

  const onSubmit = (data: TransactionFormValues) => {
    if (activeType === 'relatives') return;
    if (editingTransaction) {
      updateTransaction(editingTransaction.id, {
        title: data.title,
        amount: data.amount,
        categoryId: data.categoryId,
        transactionDate: data.transactionDate,
        description: data.description ?? '',
      });
    } else {
      addTransaction({
        transactionType: activeType,
        title: data.title,
        amount: data.amount,
        categoryId: data.categoryId,
        transactionDate: data.transactionDate,
        description: data.description ?? '',
      });
    }
    onClose();
  };

  const handleRelativeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRelativeError(null);

    const parsedAmount = Number(relativeAmount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setRelativeError('Please enter a valid amount greater than 0.');
      return;
    }

    setIsSubmittingRelative(true);
    try {
      let targetRelativeId = relativeId;
      if (isAddingRelative) {
        if (!newRelativeName.trim()) {
          setRelativeError('Please enter the relative name.');
          setIsSubmittingRelative(false);
          return;
        }
        const created = await addRelative({ name: newRelativeName.trim() });
        targetRelativeId = created.id;
      }

      if (!targetRelativeId) {
        setRelativeError('Please select a relative.');
        setIsSubmittingRelative(false);
        return;
      }

      await addRelativeTransaction({
        relativeId: targetRelativeId,
        transactionType: relativeTxType,
        amount: parsedAmount,
        transactionDate: relativeDate,
        description: relativeDescription,
        paymentStatus: 'completed',
      });

      onClose();
    } catch (err) {
      setRelativeError(
        err instanceof Error ? err.message : 'Failed to save transaction.'
      );
    } finally {
      setIsSubmittingRelative(false);
    }
  };

  const isRelatives = activeType === 'relatives';
  const isIncome = activeType === 'income';
  const title = editingTransaction
    ? `Edit ${isIncome ? 'Income' : 'Expense'}`
    : isRelatives
      ? 'Add Relative Transaction'
      : `Add ${isIncome ? 'Income' : 'Expense'}`;
  const subtitle = isRelatives
    ? 'Relatives • Personal Ledger'
    : `Home Finance • ${isIncome ? 'Income Record' : 'Expense Record'}`;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} subtitle={subtitle}>
      {!editingTransaction && (
        <div
          className={`grid ${isHomeUser ? 'grid-cols-2' : 'grid-cols-3'} gap-1.5 p-1 mb-4 bg-[#F5F5F5] border border-[#EAEAEA] rounded-[10px]`}
        >
          <button
            type="button"
            onClick={() => handleTypeChange('income')}
            className={`py-1.5 text-xs font-semibold rounded-[8px] transition-all ${
              activeType === 'income'
                ? 'bg-[#252323] text-white shadow-sm'
                : 'text-[#666666] hover:text-[#252323]'
            }`}
          >
            Income
          </button>
          <button
            type="button"
            onClick={() => handleTypeChange('expense')}
            className={`py-1.5 text-xs font-semibold rounded-[8px] transition-all ${
              activeType === 'expense'
                ? 'bg-[#252323] text-white shadow-sm'
                : 'text-[#666666] hover:text-[#252323]'
            }`}
          >
            Expense
          </button>
          {!isHomeUser && (
            <button
              type="button"
              onClick={() => handleTypeChange('relatives')}
              className={`py-1.5 text-xs font-semibold rounded-[8px] transition-all ${
                activeType === 'relatives'
                  ? 'bg-[#252323] text-white shadow-sm'
                  : 'text-[#666666] hover:text-[#252323]'
              }`}
            >
              Relatives
            </button>
          )}
        </div>
      )}

      {isRelatives ? (
        <form onSubmit={handleRelativeSubmit} className="space-y-4">
          {relativeError && (
            <div className="rounded-[10px] border border-[#C93B3B]/30 bg-[#C93B3B]/10 px-3 py-2 text-xs text-[#C93B3B]">
              {relativeError}
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-[#252323]">
                Relative <span className="text-[#C93B3B]">*</span>
              </label>
              {relatives.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsAddingRelative((prev) => !prev)}
                  className="text-xs font-medium text-[#252323] underline"
                >
                  {isAddingRelative ? 'Select existing' : '+ Add Relative'}
                </button>
              )}
            </div>

            {isAddingRelative ? (
              <input
                type="text"
                placeholder="Enter relative name (e.g. Uncle Ahmed)"
                value={newRelativeName}
                onChange={(e) => setNewRelativeName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323]"
              />
            ) : (
              <select
                value={relativeId}
                onChange={(e) => setRelativeId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323]"
              >
                {relatives.map((rel) => (
                  <option key={rel.id} value={rel.id}>
                    {rel.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Transaction Type <span className="text-[#C93B3B]">*</span>
            </label>
            <select
              value={relativeTxType}
              onChange={(e) =>
                setRelativeTxType(e.target.value as RelativeTransactionType)
              }
              className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323]"
            >
              {RELATIVE_TX_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Amount (₹) <span className="text-[#C93B3B]">*</span>
              </label>
              <input
                type="number"
                step="any"
                placeholder="e.g. 5000"
                value={relativeAmount}
                onChange={(e) => setRelativeAmount(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Date <span className="text-[#C93B3B]">*</span>
              </label>
              <DatePicker value={relativeDate} onChange={setRelativeDate} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Description / Notes
            </label>
            <textarea
              rows={2}
              placeholder="Optional note..."
              value={relativeDescription}
              onChange={(e) => setRelativeDescription(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323] resize-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmittingRelative}>
              {isSubmittingRelative ? 'Saving...' : 'Save Transaction'}
            </Button>
          </div>
        </form>
      ) : (
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Title <span className="text-[#C93B3B]">*</span>
          </label>
          <input
            type="text"
            placeholder="e.g. Grocery, Electricity, Salary"
            {...register('title')}
            className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323]"
          />
          {errors.title && (
            <p className="mt-1 text-xs text-[#C93B3B]">
              {errors.title.message}
            </p>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Amount (₹) <span className="text-[#C93B3B]">*</span>
          </label>
          <input
            type="number"
            step="any"
            placeholder="e.g. 5000"
            {...register('amount', { valueAsNumber: true })}
            className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323] focus:ring-2 focus:ring-[#252323]/15"
          />
          {errors.amount && (
            <p className="mt-1 text-xs text-[#C93B3B]">
              {errors.amount.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#252323]">
              {isIncome ? 'Income Source' : 'Expense Category'}{' '}
              <span className="text-[#C93B3B]">*</span>
            </label>
            <button
              type="button"
              onClick={() => setIsAddingCategory((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#252323] hover:underline"
            >
              <Plus className="w-3 h-3" />
              New Category
            </button>
          </div>

          {isAddingCategory ? (
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder={`New ${isIncome ? 'income' : 'expense'} category`}
                className="flex-1 h-9 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              />
              <Button
                type="button"
                size="sm"
                onClick={handleCreateCategory}
                disabled={!newCategoryName.trim()}
              >
                Add
              </Button>
            </div>
          ) : null}

          <select
            {...register('categoryId')}
            className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323] focus:ring-2 focus:ring-[#252323]/15"
          >
            <option value="">Select a category</option>
            {filteredCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <p className="mt-1 text-xs text-[#C93B3B]">
              {errors.categoryId.message}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Date <span className="text-[#C93B3B]">*</span>
          </label>
          <DatePicker
            value={watch('transactionDate')}
            onChange={(val) =>
              setValue('transactionDate', val, { shouldValidate: true })
            }
          />
          {errors.transactionDate && (
            <p className="mt-1 text-xs text-[#C93B3B]">
              {errors.transactionDate.message}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Description <span className="text-[#A0A0A0]">(Optional)</span>
          </label>
          <input
            type="text"
            placeholder={
              isIncome
                ? 'e.g. Morning Tuition Batch Fees'
                : 'e.g. Monthly Grocery at D-Mart'
            }
            {...register('description')}
            className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323] focus:ring-2 focus:ring-[#252323]/15"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-[#C93B3B]">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="pt-2 flex items-center justify-end gap-3">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {editingTransaction
              ? 'Save Changes'
              : `Save ${isIncome ? 'Income' : 'Expense'}`}
          </Button>
        </div>
      </form>
      )}
    </Modal>
  );
};
