import { FolderKanban, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { Category, TransactionType } from '../../types/finance';
import { formatCurrency } from '../../utils/format';

export const CategoriesPage: React.FC = () => {
  const {
    categories,
    transactions,
    addCategory,
    updateCategory,
    deleteCategory,
  } = useHomeFinance();

  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [formType, setFormType] = useState<TransactionType>('income');
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');

  const [deletingCat, setDeletingCat] = useState<Category | null>(null);
  const [reassignToId, setReassignToId] = useState('');

  const statsMap = useMemo(() => {
    const map = new Map<string, { count: number; total: number }>();
    for (const tx of transactions) {
      const prev = map.get(tx.categoryId) ?? { count: 0, total: 0 };
      map.set(tx.categoryId, {
        count: prev.count + 1,
        total: prev.total + tx.amount,
      });
    }
    return map;
  }, [transactions]);

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((c) => c.name.toLowerCase().includes(q));
  }, [categories, search]);

  const incomeCategories = filteredCategories.filter((c) => c.type === 'income');
  const expenseCategories = filteredCategories.filter(
    (c) => c.type === 'expense'
  );

  const openAdd = (type: TransactionType) => {
    setEditingCat(null);
    setFormType(type);
    setCatName('');
    setFormOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCat(cat);
    setFormType(cat.type);
    setCatName(cat.name);
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    if (editingCat) {
      updateCategory(editingCat.id, catName);
    } else {
      addCategory({ type: formType, name: catName });
    }
    setFormOpen(false);
  };

  const openDelete = (cat: Category) => {
    setDeletingCat(cat);
    const alternatives = categories.filter(
      (c) => c.type === cat.type && c.id !== cat.id
    );
    setReassignToId(alternatives[0]?.id ?? '');
  };

  const handleConfirmDelete = () => {
    if (!deletingCat) return;
    const stats = statsMap.get(deletingCat.id);
    if (stats && stats.count > 0) {
      if (!reassignToId) return;
      deleteCategory(deletingCat.id, reassignToId);
    } else {
      deleteCategory(deletingCat.id);
    }
    setDeletingCat(null);
  };

  const renderSection = (
    sectionTitle: string,
    type: TransactionType,
    items: Category[]
  ) => (
    <Card padding="none">
      <div className="px-5 py-4 border-b border-[#EAEAEA] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h3 className="text-base font-semibold text-[#252323]">
            {sectionTitle}
          </h3>
          <Badge variant={type === 'income' ? 'income' : 'neutral'}>
            {items.length}
          </Badge>
        </div>
        <Button size="sm" className="whitespace-nowrap shrink-0" onClick={() => openAdd(type)}>
          <Plus className="w-3.5 h-3.5 shrink-0" />
          Add {type === 'income' ? 'Income' : 'Expense'} Category
        </Button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<FolderKanban className="w-5 h-5" />}
          title={
            search.trim()
              ? 'No categories found'
              : 'No categories yet. Create your first category to get started.'
          }
          description={
            search.trim()
              ? 'Try adjusting your search or add a new category.'
              : `Create your first ${type} category for this module.`
          }
        />
      ) : (
        <div className="divide-y divide-[#EFEFEF]">
          {items.map((cat) => {
            const stats = statsMap.get(cat.id) ?? { count: 0, total: 0 };
            return (
              <div
                key={cat.id}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F5F5F5]/60"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#252323] truncate">
                    {cat.name}
                  </p>
                  <p className="text-xs text-[#666666]">
                    {stats.count}{' '}
                    {stats.count === 1 ? 'transaction' : 'transactions'}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span
                    className={`text-sm font-semibold ${
                      type === 'income' ? 'text-[#1E7E45]' : 'text-[#252323]'
                    }`}
                  >
                    {formatCurrency(stats.total)}
                  </span>

                  <div className="inline-flex items-center gap-1">
                    <button
                      onClick={() => openEdit(cat)}
                      className="p-1.5 text-[#666666] hover:text-[#252323] hover:bg-[#F5F5F5] rounded-[8px]"
                      aria-label="Edit category"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => openDelete(cat)}
                      className="p-1.5 text-[#666666] hover:text-[#C93B3B] hover:bg-[#FDF2F2] rounded-[8px]"
                      aria-label="Delete category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );

  const deletingStats = deletingCat ? statsMap.get(deletingCat.id) : null;
  const reassignOptions = deletingCat
    ? categories.filter(
        (c) => c.type === deletingCat.type && c.id !== deletingCat.id
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            Categories
          </h2>
          <p className="text-sm text-[#666666]">
            Manage separate income sources and expense categories for Home
            Finance.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#666666] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories..."
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {renderSection('Income Categories', 'income', incomeCategories)}
        {renderSection('Expense Categories', 'expense', expenseCategories)}
      </div>

      {/* Add / Edit Category Modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={
          editingCat
            ? 'Edit Category'
            : `Add ${formType === 'income' ? 'Income' : 'Expense'} Category`
        }
        maxWidth="sm"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Category Name <span className="text-[#C93B3B]">*</span>
            </label>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="e.g. Rental Income"
              required
              className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit">
              {editingCat ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Category Modal (with Reassignment Guard) */}
      <Modal
        isOpen={Boolean(deletingCat)}
        onClose={() => setDeletingCat(null)}
        title="Delete Category"
        maxWidth="sm"
      >
        {deletingCat && (
          <div className="space-y-4">
            {deletingStats && deletingStats.count > 0 ? (
              <>
                <p className="text-sm text-[#252323]">
                  <strong>{deletingCat.name}</strong> is currently used by{' '}
                  <strong>{deletingStats.count}</strong>{' '}
                  {deletingStats.count === 1 ? 'transaction' : 'transactions'}.
                  Please reassign them to another{' '}
                  {deletingCat.type === 'income' ? 'income' : 'expense'}{' '}
                  category before deleting.
                </p>
                {reassignOptions.length > 0 ? (
                  <div>
                    <label className="block text-xs font-medium text-[#252323] mb-1.5">
                      Reassign transactions to
                    </label>
                    <select
                      value={reassignToId}
                      onChange={(e) => setReassignToId(e.target.value)}
                      className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
                    >
                      {reassignOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <p className="text-xs text-[#C93B3B]">
                    No other {deletingCat.type} category available to reassign
                    to. Create another category first.
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-[#252323]">
                Are you sure you want to delete{' '}
                <strong>{deletingCat.name}</strong>?
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="outline" onClick={() => setDeletingCat(null)}>
                Cancel
              </Button>
              <Button
                variant="danger"
                onClick={handleConfirmDelete}
                disabled={
                  Boolean(deletingStats && deletingStats.count > 0) &&
                  !reassignToId
                }
              >
                {deletingStats && deletingStats.count > 0
                  ? 'Reassign & Delete'
                  : 'Delete'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
