import React, { useEffect, useState } from 'react';
import { useRelatives } from '../../hooks/useRelatives';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

interface AddRelativeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AddRelativeModal: React.FC<AddRelativeModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { addRelative } = useRelatives();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setName('');
      setPhone('');
      setNote('');
      setError(null);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a relative name.');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await addRelative({ name: name.trim(), phone, note });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add relative.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Relative"
      subtitle="Create a profile to track money given, received, and pending."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Name <span className="text-[#C93B3B]">*</span>
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Jawed Bhai"
            className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Phone <span className="text-[#A0A0A0]">(Optional)</span>
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98765 43210"
            className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#252323] mb-1.5">
            Note <span className="text-[#A0A0A0]">(Optional)</span>
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. Cousin, Uncle..."
            className="w-full h-10 px-3 text-sm bg-white border border-[#EBEBEB] rounded-lg focus:outline-none focus:border-[#252323]"
          />
        </div>

        {error && <p className="text-xs text-[#C93B3B]">{error}</p>}

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Adding...' : 'Add Relative'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
