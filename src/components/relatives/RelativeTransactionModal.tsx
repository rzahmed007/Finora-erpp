import { format } from 'date-fns';
import React, { useEffect, useState } from 'react';
import { useRelatives } from '../../hooks/useRelatives';
import type { RelativeTransactionType } from '../../types/relatives';
import { Button } from '../common/Button';
import { DatePicker } from '../common/DatePicker';
import { Modal } from '../common/Modal';

interface RelativeTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultRelativeId?: string;
}

const TX_TYPE_OPTIONS: {
  value: RelativeTransactionType;
  label: string;
}[] = [
  { value: 'money_given', label: 'Money Given' },
  { value: 'money_received', label: 'Money Received' },
  { value: 'repayment_received', label: 'Repayment Received' },
  { value: 'repayment_made', label: 'Repayment Made' },
];

export const RelativeTransactionModal: React.FC<
  RelativeTransactionModalProps
> = ({ isOpen, onClose, defaultRelativeId }) => {
  const { relatives, addRelative, addRelativeTransaction } = useRelatives();

  const [relativeId, setRelativeId] = useState(defaultRelativeId ?? '');
  const [isAddingRelative, setIsAddingRelative] = useState(false);
  const [newRelativeName, setNewRelativeName] = useState('');
  const [transactionType, setTransactionType] =
    useState<RelativeTransactionType>('money_given');
  const [amount, setAmount] = useState('');
  const [transactionDate, setTransactionDate] = useState(
    format(new Date(), 'yyyy-MM-dd')
  );
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setRelativeId(defaultRelativeId || relatives[0]?.id || '');
      setIsAddingRelative(relatives.length === 0);
      setNewRelativeName('');
      setTransactionType('money_given');
      setAmount('');
      setTransactionDate(format(new Date(), 'yyyy-MM-dd'));
      setDescription('');
      setError(null);
    }
  }, [isOpen, defaultRelativeId, relatives]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Please enter a valid amount greater than 0.');
      return;
    }

    setIsSubmitting(true);
    try {
      let targetRelativeId = relativeId;
      if (isAddingRelative) {
        if (!newRelativeName.trim()) {
          setError('Please enter the relative name.');
          setIsSubmitting(false);
          return;
        }
        const created = await addRelative({ name: newRelativeName.trim() });
        targetRelativeId = created.id;
      }

      if (!targetRelativeId) {
        setError('Please select a relative.');
        setIsSubmitting(false);
        return;
      }

      await addRelativeTransaction({
        relativeId: targetRelativeId,
        transactionType,
        amount: parsedAmount,
        transactionDate,
        description,
        paymentStatus: 'completed',
      });

      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save transaction.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Relative Transaction"
      subtitle="Record money given, received, or repaid with a relative."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Relative Selector */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium text-[#252323]">
              Relative <span className="text-[#C93B3B]">*</span>
            </label>
            {relatives.length > 0 && (
              <button
                type="button"
                onClick={() => setIsAddingRelative((prev) => !prev)}
                className="text-xs font-medium text-[#252323] hover:underline"
              >
                {isAddingRelative ? 'Select existing' : '+ New relative'}
              </button>
            )}
          </div>

          {isAddingRelative ? (
            <input
              type="text"
              value={newRelativeName}
              onChange={(e) => setNewRelativeName(e.target.value)}
              placeholder="e.g. Jawed Bhai"
              className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
            />
          ) : (
            <select
              value={relativeId}
              onChange={(e) => setRelativeId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
            >
              <option value="">Select a relative</option>
              {relatives.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Transaction Type */}
        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Transaction Type <span className="text-[#C93B3B]">*</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            {TX_TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTransactionType(opt.value)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                  transactionType === opt.value
                    ? 'bg-[#252323] text-white border-[#252323]'
                    : 'bg-white text-[#252323] border-[#EBEBEB] hover:bg-[#F5F5F5]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Amount & Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Amount (₹) <span className="text-[#C93B3B]">*</span>
            </label>
            <input
              type="number"
              step="any"
              placeholder="e.g. 5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Date <span className="text-[#C93B3B]">*</span>
            </label>
            <DatePicker
              value={transactionDate}
              onChange={setTransactionDate}
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Description / Note <span className="text-[#A0A0A0]">(Optional)</span>
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Medical help, family event..."
            className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
          />
        </div>

        {error && <p className="text-xs text-[#C93B3B]">{error}</p>}

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save Transaction'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
