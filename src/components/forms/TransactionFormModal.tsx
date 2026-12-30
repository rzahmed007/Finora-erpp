import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { Plus } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { Transaction, TransactionType } from '../../types/finance';
import { Button } from '../common/Button';
import { DatePicker } from '../common/DatePicker';
import { Modal } from '../common/Modal';

const transactionSchema = z.object({
  amount: z
    .number({ message: 'Please enter a valid amount' })
    .positive('Amount must be greater than 0'),
  categoryId: z.string().min(1, 'Please select a category'),
  transactionDate: z.string().min(1, 'Date is required'),
  description: z.string().max(200, 'Description is too long').optional(),
});

type TransactionFormValues = z.infer<typeof transactionSchema>;

interface TransactionFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: TransactionType;
  editingTransaction?: Transaction | null;
}

export const TransactionFormModal: React.FC<TransactionFormModalProps> = ({
  isOpen,
  onClose,
  type,
  editingTransaction,
}) => {
  const { categories, addTransaction, updateTransaction, addCategory } =
    useHomeFinance();
  const [activeType, setActiveType] = useState<TransactionType>(type);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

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
          amount: editingTransaction.amount,
          categoryId: editingTransaction.categoryId,
          transactionDate: editingTransaction.transactionDate,
          description: editingTransaction.description,
        });
      } else {
        reset({
          amount: undefined,
          categoryId: initialCategories[0]?.id ?? '',
          transactionDate: format(new Date(), 'yyyy-MM-dd'),
          description: '',
        });
      }
      setIsAddingCategory(false);
      setNewCategoryName('');
    }
  }, [isOpen, editingTransaction, type]);

  const handleTypeChange = (nextType: TransactionType) => {
    setActiveType(nextType);
    const nextCategories = categories.filter((c) => c.type === nextType);
    setValue('categoryId', nextCategories[0]?.id ?? '', { shouldValidate: true });
    setIsAddingCategory(false);
    setNewCategoryName('');
  };

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = await addCategory({ type: activeType, name: trimmed });
    setValue('categoryId', created.id, { shouldValidate: true });
    setNewCategoryName('');
    setIsAddingCategory(false);
  };

  const onSubmit = (data: TransactionFormValues) => {
    if (editingTransaction) {
      updateTransaction(editingTransaction.id, {
        amount: data.amount,
        categoryId: data.categoryId,
        transactionDate: data.transactionDate,
        description: data.description ?? '',
      });
    } else {
      addTransaction({
        transactionType: activeType,
        amount: data.amount,
        categoryId: data.categoryId,
        transactionDate: data.transactionDate,
        description: data.description ?? '',
      });
    }
    onClose();
  };

  const isIncome = activeType === 'income';
  const title = editingTransaction
    ? `Edit ${isIncome ? 'Income' : 'Expense'}`
    : `Add ${isIncome ? 'Income' : 'Expense'}`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      subtitle={`Home Finance • ${isIncome ? 'Income Record' : 'Expense Record'}`}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {!editingTransaction && (
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F5F5F5] border border-[#EAEAEA] rounded-[10px]">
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
          </div>
        )}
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
    </Modal>
  );
};
