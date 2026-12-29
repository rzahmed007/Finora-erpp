import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { Plus } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { Transaction, TransactionType } from '../../types/finance';
import { Button } from '../common/Button';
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
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  const filteredCategories = categories.filter((c) => c.type === type);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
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
          categoryId: filteredCategories[0]?.id ?? '',
          transactionDate: format(new Date(), 'yyyy-MM-dd'),
          description: '',
        });
      }
      setIsAddingCategory(false);
      setNewCategoryName('');
    }
  }, [isOpen, editingTransaction, type]);

  const handleCreateCategory = async () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = await addCategory({ type, name: trimmed });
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
        transactionType: type,
        amount: data.amount,
        categoryId: data.categoryId,
        transactionDate: data.transactionDate,
        description: data.description ?? '',
      });
    }
    onClose();
  };

  const isIncome = type === 'income';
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
        <div>
          <label className="block text-xs font-medium text-[#333333] mb-1.5">
            Amount (₹) <span className="text-[#D14343]">*</span>
          </label>
          <input
            type="number"
            step="any"
            placeholder="e.g. 5000"
            {...register('amount', { valueAsNumber: true })}
            className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720] focus:ring-2 focus:ring-[#1B4720]/15"
          />
          {errors.amount && (
            <p className="mt-1 text-xs text-[#D14343]">
              {errors.amount.message}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#333333]">
              {isIncome ? 'Income Source' : 'Expense Category'}{' '}
              <span className="text-[#D14343]">*</span>
            </label>
            <button
              type="button"
              onClick={() => setIsAddingCategory((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4720] hover:underline"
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
                className="flex-1 h-9 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720]"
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
            className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720] focus:ring-2 focus:ring-[#1B4720]/15"
          >
            <option value="">Select a category</option>
            {filteredCategories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <p className="mt-1 text-xs text-[#D14343]">
              {errors.categoryId.message}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#333333] mb-1.5">
            Date <span className="text-[#D14343]">*</span>
          </label>
          <input
            type="date"
            {...register('transactionDate')}
            className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720] focus:ring-2 focus:ring-[#1B4720]/15"
          />
          {errors.transactionDate && (
            <p className="mt-1 text-xs text-[#D14343]">
              {errors.transactionDate.message}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-medium text-[#333333] mb-1.5">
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
            className="w-full h-10 px-3 text-sm bg-white border border-[#E5E7E5] rounded-[10px] focus:outline-none focus:border-[#1B4720] focus:ring-2 focus:ring-[#1B4720]/15"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-[#D14343]">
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
