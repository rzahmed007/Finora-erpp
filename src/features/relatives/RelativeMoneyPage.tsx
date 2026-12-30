import { format } from 'date-fns';
import {
  Archive,
  ArchiveRestore,
  ArrowDownLeft,
  CheckCircle2,
  HandCoins,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { useAuth } from '../../hooks/useAuth';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import { relativeMoneyService } from '../../services/supabase/relativeMoneyService';
import type {
  HomeRelative,
  HomeRelativeMoneyRecord,
  HomeRelativeRepayment,
  RelativeMoneyType,
  RelativeWiseSummary,
} from '../../types/finance';
import { formatCurrency, formatDate } from '../../utils/format';

const RELATIONSHIPS = [
  'Mother',
  'Father',
  'Brother',
  'Sister',
  'Aunt',
  'Uncle',
  'Other',
];

export const RelativeMoneyPage: React.FC = () => {
  const { user } = useAuth();
  const { activeModule, setActiveModule, settings } = useHomeFinance();

  const [relatives, setRelatives] = useState<HomeRelative[]>([]);
  const [records, setRecords] = useState<HomeRelativeMoneyRecord[]>([]);
  const [repayments, setRepayments] = useState<HomeRelativeRepayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Filters
  const [filterRelativeId, setFilterRelativeId] = useState<string>('all');
  const [filterType, setFilterType] = useState<'all' | RelativeMoneyType>('all');
  const [filterFromDate, setFilterFromDate] = useState<string>('');
  const [filterToDate, setFilterToDate] = useState<string>('');
  const [showArchived, setShowArchived] = useState(false);

  // Modals
  const [relativeModalOpen, setRelativeModalOpen] = useState(false);
  const [editingRelative, setEditingRelative] = useState<HomeRelative | null>(null);
  const [relName, setRelName] = useState('');
  const [relRelationship, setRelRelationship] = useState('Mother');
  const [relMobile, setRelMobile] = useState('');
  const [relNotes, setRelNotes] = useState('');
  const [isSavingRelative, setIsSavingRelative] = useState(false);

  const [recordModalOpen, setRecordModalOpen] = useState(false);
  const [recRelativeId, setRecRelativeId] = useState('');
  const [recAmount, setRecAmount] = useState('');
  const [recType, setRecType] = useState<RelativeMoneyType>('borrowed');
  const [recDate, setRecDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [recDueDate, setRecDueDate] = useState('');
  const [recDescription, setRecDescription] = useState('');
  const [isSavingRecord, setIsSavingRecord] = useState(false);

  const [repaymentRecord, setRepaymentRecord] =
    useState<HomeRelativeMoneyRecord | null>(null);
  const [repAmount, setRepAmount] = useState('');
  const [repDate, setRepDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [repNotes, setRepNotes] = useState('');
  const [isSavingRepayment, setIsSavingRepayment] = useState(false);

  const [deletingRelative, setDeletingRelative] = useState<HomeRelative | null>(
    null
  );

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 3500);
  };

  const loadData = useCallback(async () => {
    if (!user?.id || activeModule !== 'home') {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const [rels, recs, reps] = await Promise.all([
        relativeMoneyService.getRelatives(user.id),
        relativeMoneyService.getMoneyRecords(user.id),
        relativeMoneyService.getRepayments(user.id),
      ]);
      setRelatives(rels);
      setRecords(recs);
      setRepayments(reps);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load relative money data.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, activeModule]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const repaymentsByRecord = useMemo(() => {
    const map = new Map<string, HomeRelativeRepayment[]>();
    for (const rep of repayments) {
      const list = map.get(rep.moneyRecordId) ?? [];
      list.push(rep);
      map.set(rep.moneyRecordId, list);
    }
    return map;
  }, [repayments]);

  const repaidTotalByRecord = useMemo(() => {
    const map = new Map<string, number>();
    for (const rep of repayments) {
      map.set(rep.moneyRecordId, (map.get(rep.moneyRecordId) ?? 0) + rep.amount);
    }
    return map;
  }, [repayments]);

  const relativeMap = useMemo(() => {
    const map = new Map<string, HomeRelative>();
    for (const r of relatives) map.set(r.id, r);
    return map;
  }, [relatives]);

  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (filterRelativeId !== 'all' && rec.relativeId !== filterRelativeId) {
        return false;
      }
      if (filterType !== 'all' && rec.moneyType !== filterType) {
        return false;
      }
      if (filterFromDate && rec.receivedDate < filterFromDate) {
        return false;
      }
      if (filterToDate && rec.receivedDate > filterToDate) {
        return false;
      }
      return true;
    });
  }, [records, filterRelativeId, filterType, filterFromDate, filterToDate]);

  const summary = useMemo(() => {
    let totalReceived = 0;
    let totalBorrowed = 0;
    let totalSupport = 0;
    let totalRepaid = 0;

    for (const rec of filteredRecords) {
      totalReceived += rec.amount;
      if (rec.moneyType === 'borrowed') {
        totalBorrowed += rec.amount;
        totalRepaid += repaidTotalByRecord.get(rec.id) ?? 0;
      } else {
        totalSupport += rec.amount;
      }
    }

    return {
      totalReceived,
      totalBorrowed,
      totalSupport,
      totalRepaid,
      totalOutstanding: Math.max(0, totalBorrowed - totalRepaid),
    };
  }, [filteredRecords, repaidTotalByRecord]);

  const relativeSummaries = useMemo<RelativeWiseSummary[]>(() => {
    const visibleRelatives = relatives.filter((r) =>
      showArchived ? true : !r.isArchived
    );
    return visibleRelatives.map((rel) => {
      const relRecords = records.filter((r) => r.relativeId === rel.id);
      let borrowed = 0;
      let repaid = 0;
      let support = 0;
      for (const rec of relRecords) {
        if (rec.moneyType === 'borrowed') {
          borrowed += rec.amount;
          repaid += repaidTotalByRecord.get(rec.id) ?? 0;
        } else {
          support += rec.amount;
        }
      }
      return {
        relative: rel,
        borrowed,
        repaid,
        outstanding: Math.max(0, borrowed - repaid),
        support,
        recordCount: relRecords.length,
      };
    });
  }, [relatives, records, repaidTotalByRecord, showArchived]);

  const openAddRelative = () => {
    setEditingRelative(null);
    setRelName('');
    setRelRelationship('Mother');
    setRelMobile('');
    setRelNotes('');
    setRelativeModalOpen(true);
  };

  const openEditRelative = (rel: HomeRelative) => {
    setEditingRelative(rel);
    setRelName(rel.name);
    setRelRelationship(rel.relationship);
    setRelMobile(rel.mobileNumber ?? '');
    setRelNotes(rel.notes ?? '');
    setRelativeModalOpen(true);
  };

  const handleSaveRelative = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !relName.trim()) return;
    setIsSavingRelative(true);
    setError(null);
    try {
      if (editingRelative) {
        await relativeMoneyService.updateRelative(user.id, editingRelative.id, {
          name: relName,
          relationship: relRelationship,
          mobileNumber: relMobile,
          notes: relNotes,
        });
        showSuccess('Relative updated.');
      } else {
        await relativeMoneyService.createRelative(user.id, {
          name: relName,
          relationship: relRelationship,
          mobileNumber: relMobile,
          notes: relNotes,
        });
        showSuccess('Relative added.');
      }
      setRelativeModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save relative.');
    } finally {
      setIsSavingRelative(false);
    }
  };

  const handleArchiveToggle = async (rel: HomeRelative) => {
    if (!user?.id) return;
    setError(null);
    try {
      await relativeMoneyService.archiveRelative(
        user.id,
        rel.id,
        !rel.isArchived
      );
      showSuccess(rel.isArchived ? 'Relative restored.' : 'Relative archived.');
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to update relative.'
      );
    }
  };

  const handleDeleteRelative = async () => {
    if (!user?.id || !deletingRelative) return;
    setError(null);
    try {
      await relativeMoneyService.deleteRelative(user.id, deletingRelative.id);
      showSuccess('Relative deleted.');
      setDeletingRelative(null);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to delete relative.'
      );
    }
  };

  const openRecordModal = (defaultRelativeId?: string) => {
    const activeRels = relatives.filter((r) => !r.isArchived);
    setRecRelativeId(defaultRelativeId ?? activeRels[0]?.id ?? '');
    setRecAmount('');
    setRecType('borrowed');
    setRecDate(format(new Date(), 'yyyy-MM-dd'));
    setRecDueDate('');
    setRecDescription('');
    setRecordModalOpen(true);
  };

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !recRelativeId) return;
    const amt = Number(recAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Please enter a valid positive amount.');
      return;
    }
    setIsSavingRecord(true);
    setError(null);
    try {
      await relativeMoneyService.createMoneyRecord(user.id, {
        relativeId: recRelativeId,
        amount: amt,
        moneyType: recType,
        receivedDate: recDate,
        dueDate: recType === 'borrowed' ? recDueDate : undefined,
        description: recDescription,
      });
      setRecordModalOpen(false);
      showSuccess('Money record saved.');
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to save money record.'
      );
    } finally {
      setIsSavingRecord(false);
    }
  };

  const openRepaymentModal = (rec: HomeRelativeMoneyRecord) => {
    setRepaymentRecord(rec);
    setRepAmount('');
    setRepDate(format(new Date(), 'yyyy-MM-dd'));
    setRepNotes('');
  };

  const handleSaveRepayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id || !repaymentRecord) return;
    const repaidSoFar = repaidTotalByRecord.get(repaymentRecord.id) ?? 0;
    const remaining = Math.max(0, repaymentRecord.amount - repaidSoFar);
    const amt = Number(repAmount);

    if (!Number.isFinite(amt) || amt <= 0) {
      setError('Please enter a valid positive repayment amount.');
      return;
    }
    if (amt > remaining) {
      setError(
        `Repayment cannot exceed the remaining balance of ${formatCurrency(remaining)}.`
      );
      return;
    }

    setIsSavingRepayment(true);
    setError(null);
    try {
      await relativeMoneyService.createRepayment(user.id, {
        moneyRecordId: repaymentRecord.id,
        amount: amt,
        repaymentDate: repDate,
        notes: repNotes,
      });
      setRepAmount('');
      setRepNotes('');
      showSuccess('Repayment recorded.');
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to record repayment.'
      );
    } finally {
      setIsSavingRepayment(false);
    }
  };

  // Strict Home Finance isolation
  if (activeModule !== 'home') {
    return (
      <div className="max-w-3xl mx-auto py-8">
        <Card>
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="Home Finance Feature Only"
            description="Relative Money Tracker is strictly part of Home Finance and is not available in Personal Finance."
            action={
              <Button onClick={() => setActiveModule('home')}>
                Switch to Home Finance
              </Button>
            }
          />
        </Card>
      </div>
    );
  }

  const activeRelatives = relatives.filter((r) => !r.isArchived);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#252323] tracking-tight">
            Relative Money Tracker
          </h2>
          <p className="text-sm text-[#666666]">
            Track money received from relatives, separate borrowed funds from
            financial support, and manage repayments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="secondary" onClick={openAddRelative}>
            <UserPlus className="w-4 h-4" />
            Add Relative
          </Button>
          <Button
            onClick={() => openRecordModal()}
            disabled={activeRelatives.length === 0}
          >
            <Plus className="w-4 h-4" />
            Record Money Received
          </Button>
        </div>
      </div>

      {/* Feedback */}
      {error && (
        <div className="px-4 py-3 rounded-[10px] bg-[#FDF2F2] border border-[#C93B3B]/20 text-sm text-[#C93B3B]">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="px-4 py-3 rounded-[10px] bg-[#F5F5F5] border border-[#252323]/20 text-sm text-[#252323] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <p className="text-xs font-medium text-[#666666]">
            Total Money Received
          </p>
          <p className="mt-2 text-xl font-bold text-[#252323]">
            {formatCurrency(summary.totalReceived)}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">
            Borrowed + Financial Support
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#666666]">Total Borrowed</p>
          <p className="mt-2 text-xl font-bold text-[#252323]">
            {formatCurrency(summary.totalBorrowed)}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">
            Liability (must be returned)
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#666666]">
            Financial Support
          </p>
          <p className="mt-2 text-xl font-bold text-[#1E7E45]">
            {formatCurrency(summary.totalSupport)}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">
            Non-repayable support
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#666666]">Total Repaid</p>
          <p className="mt-2 text-xl font-bold text-[#252323]">
            {formatCurrency(summary.totalRepaid)}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">
            Principal returned
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#666666]">
            Total Outstanding
          </p>
          <p className="mt-2 text-xl font-bold text-[#C93B3B]">
            {formatCurrency(summary.totalOutstanding)}
          </p>
          <p className="mt-1 text-[11px] text-[#666666]">
            Remaining to repay
          </p>
        </Card>
      </div>

      {/* Relative-Wise Summary */}
      <Card padding="none">
        <div className="px-5 py-4 border-b border-[#EAEAEA] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#252323]">
              Relative-Wise Summary
            </h3>
            <p className="text-xs text-[#666666]">
              Overview of borrowed, repaid, outstanding, and support amounts per
              relative.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#666666] cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-[#D6D6D6] text-[#252323] focus:ring-[#252323]"
            />
            Show archived relatives
          </label>
        </div>

        {isLoading ? (
          <div className="p-8 text-center text-sm text-[#666666]">
            Loading relatives...
          </div>
        ) : relativeSummaries.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No relatives added yet"
            description="Add a relative like Mother, Father, or Aunt to start tracking money received."
            action={
              <Button size="sm" onClick={openAddRelative}>
                <UserPlus className="w-4 h-4" />
                Add Relative
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAEAEA] bg-[#F5F5F5]/60 text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                  <th className="py-3 px-4">Relative</th>
                  <th className="py-3 px-4 text-right">Borrowed</th>
                  <th className="py-3 px-4 text-right">Repaid</th>
                  <th className="py-3 px-4 text-right">Outstanding</th>
                  <th className="py-3 px-4 text-right">Support</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA] text-sm">
                {relativeSummaries.map((item) => (
                  <tr
                    key={item.relative.id}
                    className="hover:bg-[#F5F5F5]/60 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-[#252323]">
                          {item.relative.name}
                        </span>
                        <Badge variant="neutral">
                          {item.relative.relationship}
                        </Badge>
                        {item.relative.isArchived && (
                          <Badge variant="warning">Archived</Badge>
                        )}
                      </div>
                      {item.relative.mobileNumber && (
                        <p className="text-xs text-[#666666] mt-0.5">
                          {item.relative.mobileNumber}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-[#252323]">
                      {formatCurrency(item.borrowed)}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-[#252323]">
                      {formatCurrency(item.repaid)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold text-[#C93B3B]">
                      {formatCurrency(item.outstanding)}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-[#1E7E45]">
                      {formatCurrency(item.support)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openRecordModal(item.relative.id)}
                          className="p-1.5 text-[#252323] hover:bg-[#F5F5F5] rounded-[8px]"
                          title="Record money received"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditRelative(item.relative)}
                          className="p-1.5 text-[#666666] hover:text-[#252323] hover:bg-[#F5F5F5] rounded-[8px]"
                          title="Edit relative"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleArchiveToggle(item.relative)}
                          className="p-1.5 text-[#666666] hover:text-[#252323] hover:bg-[#F5F5F5] rounded-[8px]"
                          title={
                            item.relative.isArchived
                              ? 'Restore relative'
                              : 'Archive relative'
                          }
                        >
                          {item.relative.isArchived ? (
                            <ArchiveRestore className="w-4 h-4" />
                          ) : (
                            <Archive className="w-4 h-4" />
                          )}
                        </button>
                        {item.recordCount === 0 && (
                          <button
                            type="button"
                            onClick={() => setDeletingRelative(item.relative)}
                            className="p-1.5 text-[#C93B3B] hover:bg-[#FDF2F2] rounded-[8px]"
                            title="Delete relative"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Filters & Money Records History */}
      <Card padding="none">
        <div className="px-5 py-4 border-b border-[#EAEAEA] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-[#252323]">
              Money Received History
            </h3>
            <p className="text-xs text-[#666666]">
              Filter by relative, money type, or date range.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={filterRelativeId}
              onChange={(e) => setFilterRelativeId(e.target.value)}
              className="h-9 px-3 text-xs bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            >
              <option value="all">All Relatives</option>
              {relatives.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.relationship})
                </option>
              ))}
            </select>

            <select
              value={filterType}
              onChange={(e) =>
                setFilterType(e.target.value as 'all' | RelativeMoneyType)
              }
              className="h-9 px-3 text-xs bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            >
              <option value="all">All Types</option>
              <option value="borrowed">Borrowed Money</option>
              <option value="support">Financial Support</option>
            </select>

            <input
              type="date"
              value={filterFromDate}
              onChange={(e) => setFilterFromDate(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              title="From date"
            />
            <input
              type="date"
              value={filterToDate}
              onChange={(e) => setFilterToDate(e.target.value)}
              className="h-9 px-2.5 text-xs bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              title="To date"
            />
          </div>
        </div>

        {filteredRecords.length === 0 ? (
          <EmptyState
            icon={<Wallet className="w-5 h-5" />}
            title="No money records found"
            description="Record money received from a relative to track borrowed balances and support."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAEAEA] bg-[#F5F5F5]/60 text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Relative</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Repaid</th>
                  <th className="py-3 px-4 text-right">Remaining</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAEAEA] text-sm">
                {filteredRecords.map((rec) => {
                  const rel = relativeMap.get(rec.relativeId);
                  const repaid = repaidTotalByRecord.get(rec.id) ?? 0;
                  const remaining =
                    rec.moneyType === 'borrowed'
                      ? Math.max(0, rec.amount - repaid)
                      : 0;
                  return (
                    <tr
                      key={rec.id}
                      className="hover:bg-[#F5F5F5]/60 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap text-xs text-[#666666]">
                        {formatDate(rec.receivedDate, settings.dateFormat)}
                        {rec.dueDate && (
                          <span className="block text-[11px] text-[#666666]">
                            Due: {formatDate(rec.dueDate, settings.dateFormat)}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#252323]">
                        {rel?.name ?? 'Unknown'}
                      </td>
                      <td className="py-3 px-4">
                        <Badge
                          variant={
                            rec.moneyType === 'borrowed' ? 'expense' : 'income'
                          }
                        >
                          {rec.moneyType === 'borrowed'
                            ? 'Borrowed'
                            : 'Support'}
                        </Badge>
                      </td>
                      <td className="py-3 px-4 text-xs text-[#666666] max-w-xs truncate">
                        {rec.description || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#252323]">
                        {formatCurrency(rec.amount)}
                      </td>
                      <td className="py-3 px-4 text-right text-[#666666]">
                        {rec.moneyType === 'borrowed'
                          ? formatCurrency(repaid)
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold text-[#C93B3B]">
                        {rec.moneyType === 'borrowed'
                          ? formatCurrency(remaining)
                          : '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {rec.moneyType === 'borrowed' ? (
                          <Button
                            size="sm"
                            variant={remaining > 0 ? 'primary' : 'outline'}
                            onClick={() => openRepaymentModal(rec)}
                          >
                            <HandCoins className="w-3.5 h-3.5" />
                            {remaining > 0 ? 'Repay' : 'History'}
                          </Button>
                        ) : (
                          <span className="text-xs text-[#666666]">
                            No repayment
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add/Edit Relative Modal */}
      <Modal
        isOpen={relativeModalOpen}
        onClose={() => setRelativeModalOpen(false)}
        title={editingRelative ? 'Edit Relative' : 'Add Relative'}
        subtitle="Manage relatives for Home Finance tracking."
      >
        <form onSubmit={handleSaveRelative} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Relative Name <span className="text-[#C93B3B]">*</span>
            </label>
            <input
              type="text"
              required
              value={relName}
              onChange={(e) => setRelName(e.target.value)}
              placeholder="e.g., Mother, Aunt Salma"
              className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Relationship
              </label>
              <select
                value={relRelationship}
                onChange={(e) => setRelRelationship(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              >
                {RELATIONSHIPS.map((rel) => (
                  <option key={rel} value={rel}>
                    {rel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Mobile Number (Optional)
              </label>
              <input
                type="tel"
                value={relMobile}
                onChange={(e) => setRelMobile(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Notes (Optional)
            </label>
            <textarea
              rows={2}
              value={relNotes}
              onChange={(e) => setRelNotes(e.target.value)}
              placeholder="Any helpful context..."
              className="w-full p-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRelativeModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSavingRelative}>
              {isSavingRelative ? 'Saving...' : 'Save Relative'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Record Money Received Modal */}
      <Modal
        isOpen={recordModalOpen}
        onClose={() => setRecordModalOpen(false)}
        title="Record Money Received"
        subtitle="Log borrowed money or financial support from a relative."
      >
        <form onSubmit={handleSaveRecord} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Relative <span className="text-[#C93B3B]">*</span>
            </label>
            <select
              required
              value={recRelativeId}
              onChange={(e) => setRecRelativeId(e.target.value)}
              className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            >
              {activeRelatives.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.relationship})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Amount (₹) <span className="text-[#C93B3B]">*</span>
              </label>
              <input
                type="number"
                step="0.01"
                min="1"
                required
                value={recAmount}
                onChange={(e) => setRecAmount(e.target.value)}
                placeholder="15000"
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Date Received <span className="text-[#C93B3B]">*</span>
              </label>
              <input
                type="date"
                required
                value={recDate}
                onChange={(e) => setRecDate(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Money Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setRecType('borrowed')}
                className={`h-10 px-3 text-xs font-medium rounded-[10px] border transition-colors ${
                  recType === 'borrowed'
                    ? 'bg-[#252323] text-white border-[#252323]'
                    : 'bg-white text-[#252323] border-[#EAEAEA] hover:bg-[#F5F5F5]'
                }`}
              >
                Borrowed Money
              </button>
              <button
                type="button"
                onClick={() => setRecType('support')}
                className={`h-10 px-3 text-xs font-medium rounded-[10px] border transition-colors ${
                  recType === 'support'
                    ? 'bg-[#252323] text-white border-[#252323]'
                    : 'bg-white text-[#252323] border-[#EAEAEA] hover:bg-[#F5F5F5]'
                }`}
              >
                Financial Support
              </button>
            </div>
          </div>

          {recType === 'borrowed' && (
            <div>
              <label className="block text-xs font-medium text-[#252323] mb-1.5">
                Repayment Due Date (Optional)
              </label>
              <input
                type="date"
                value={recDueDate}
                onChange={(e) => setRecDueDate(e.target.value)}
                className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Description / Notes
            </label>
            <input
              type="text"
              value={recDescription}
              onChange={(e) => setRecDescription(e.target.value)}
              placeholder="e.g., Monthly money from mother"
              className="w-full h-10 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRecordModalOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSavingRecord}>
              {isSavingRecord ? 'Saving...' : 'Save Record'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Repayment Modal */}
      <Modal
        isOpen={Boolean(repaymentRecord)}
        onClose={() => setRepaymentRecord(null)}
        title="Repayment Tracking"
        subtitle={
          repaymentRecord
            ? `Relative: ${relativeMap.get(repaymentRecord.relativeId)?.name ?? ''}`
            : undefined
        }
        maxWidth="lg"
      >
        {repaymentRecord &&
          (() => {
            const repaid = repaidTotalByRecord.get(repaymentRecord.id) ?? 0;
            const remaining = Math.max(0, repaymentRecord.amount - repaid);
            const history = repaymentsByRecord.get(repaymentRecord.id) ?? [];

            return (
              <div className="space-y-5">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-[10px] bg-[#F5F5F5] border border-[#EAEAEA]">
                    <p className="text-[11px] text-[#666666]">Borrowed</p>
                    <p className="text-sm font-bold text-[#252323] mt-0.5">
                      {formatCurrency(repaymentRecord.amount)}
                    </p>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[#F5F5F5] border border-[#EAEAEA]">
                    <p className="text-[11px] text-[#666666]">Total Repaid</p>
                    <p className="text-sm font-bold text-[#252323] mt-0.5">
                      {formatCurrency(repaid)}
                    </p>
                  </div>
                  <div className="p-3 rounded-[10px] bg-[#FDF2F2] border border-[#C93B3B]/15">
                    <p className="text-[11px] text-[#C93B3B]">Remaining</p>
                    <p className="text-sm font-bold text-[#C93B3B] mt-0.5">
                      {formatCurrency(remaining)}
                    </p>
                  </div>
                </div>

                {remaining > 0 && (
                  <form
                    onSubmit={handleSaveRepayment}
                    className="p-4 rounded-[10px] border border-[#EAEAEA] space-y-3"
                  >
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-[#252323]">
                      Record New Repayment
                    </h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-[#252323] mb-1">
                          Amount (Max {formatCurrency(remaining)})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          max={remaining}
                          required
                          value={repAmount}
                          onChange={(e) => setRepAmount(e.target.value)}
                          placeholder="5000"
                          className="w-full h-9 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#252323] mb-1">
                          Repayment Date
                        </label>
                        <input
                          type="date"
                          required
                          value={repDate}
                          onChange={(e) => setRepDate(e.target.value)}
                          className="w-full h-9 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#252323] mb-1">
                        Notes (Optional)
                      </label>
                      <input
                        type="text"
                        value={repNotes}
                        onChange={(e) => setRepNotes(e.target.value)}
                        placeholder="e.g., Bank transfer"
                        className="w-full h-9 px-3 text-sm bg-white border border-[#EAEAEA] rounded-[10px] focus:outline-none focus:border-[#252323]"
                      />
                    </div>
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={isSavingRepayment}
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5" />
                        {isSavingRepayment ? 'Recording...' : 'Record Repayment'}
                      </Button>
                    </div>
                  </form>
                )}

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-[#666666] mb-2">
                    Repayment History ({history.length})
                  </h4>
                  {history.length === 0 ? (
                    <p className="text-xs text-[#666666] py-3">
                      No repayments recorded yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EAEAEA] border border-[#EAEAEA] rounded-[10px] max-h-48 overflow-y-auto">
                      {history.map((rep) => (
                        <div
                          key={rep.id}
                          className="px-3 py-2.5 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-medium text-[#252323]">
                              {formatDate(
                                rep.repaymentDate,
                                settings.dateFormat
                              )}
                            </p>
                            {rep.notes && (
                              <p className="text-[#666666]">{rep.notes}</p>
                            )}
                          </div>
                          <span className="font-semibold text-[#252323]">
                            {formatCurrency(rep.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}
      </Modal>

      {/* Delete Relative Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingRelative)}
        onClose={() => setDeletingRelative(null)}
        onConfirm={handleDeleteRelative}
        title="Delete Relative"
        message={`Are you sure you want to delete "${deletingRelative?.name}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
};
