import { Copy, Plus, ShieldCheck, UserCheck, UserX, Users } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '../../components/common/Button';
import { Card } from '../../components/common/Card';
import { EmptyState } from '../../components/common/EmptyState';
import { Modal } from '../../components/common/Modal';
import { useHomeFinance } from '../../hooks/useHomeFinance';
import type { HomeUser } from '../../types/homeUsers';

export const HomeUsersPage: React.FC = () => {
  const {
    homeUsers,
    transactions,
    isHomeUser,
    createHomeUser,
    toggleHomeUserStatus,
  } = useHomeFinance();

  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [shareUser, setShareUser] = useState<{
    user: HomeUser;
    password: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  if (isHomeUser) {
    return (
      <Card>
        <EmptyState
          icon={<ShieldCheck className="w-5 h-5" />}
          title="Owner Access Only"
          description="Only the main Home account owner can manage Home users."
        />
      </Card>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !mobileNumber.trim() || password.length < 6) {
      setError(
        'Please enter full name, mobile number, and a password (min 6 characters).'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await createHomeUser({
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
        password,
      });
      setAddOpen(false);
      setShareUser({ user: created, password });
      setFullName('');
      setMobileNumber('');
      setPassword('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to create Home user.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyInstructions = () => {
    if (!shareUser) return;
    const text = `FINORA Home Login Instructions\nName: ${shareUser.user.fullName}\nMobile: ${shareUser.user.mobileNumber}\nPassword: ${shareUser.password}\nLogin URL: ${window.location.origin}/login`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const activeCount = homeUsers.filter((u) => u.status === 'active').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#252323]">Home Users</h2>
          <p className="text-sm text-[#666666]">
            Invite household members and manage their access to Home Finance
          </p>
        </div>
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="w-4 h-4" />
          Add Home User
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <p className="text-xs font-medium text-[#666666]">
            Total Registered Users
          </p>
          <p className="mt-1.5 text-2xl font-bold text-[#252323]">
            {homeUsers.length}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#666666]">Active Users</p>
          <p className="mt-1.5 text-2xl font-bold text-[#252323]">
            {activeCount}
          </p>
        </Card>
      </div>

      <Card padding="none">
        {homeUsers.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No Home users yet"
            description="Add a family member so they can log in and record Home income and expenses."
            action={
              <Button size="sm" onClick={() => setAddOpen(true)}>
                <Plus className="w-4 h-4" />
                Add Home User
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAEAEA] bg-[#F5F5F5]/60 text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                  <th className="py-3 px-5">Full Name</th>
                  <th className="py-3 px-4">Mobile Number</th>
                  <th className="py-3 px-4">Transactions</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEFEF] text-sm">
                {homeUsers.map((hu) => {
                  const txCount = transactions.filter(
                    (t) => t.createdBy === hu.memberUserId
                  ).length;
                  const isActive = hu.status === 'active';
                  return (
                    <tr key={hu.id} className="hover:bg-[#F5F5F5]/60">
                      <td className="py-3 px-5 font-medium text-[#252323]">
                        {hu.fullName}
                      </td>
                      <td className="py-3 px-4 text-[#666666]">
                        {hu.mobileNumber}
                      </td>
                      <td className="py-3 px-4 text-[#252323]">{txCount}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-[8px] text-xs font-medium ${
                            isActive
                              ? 'bg-[#252323] text-white'
                              : 'bg-[#F5F5F5] text-[#666666]'
                          }`}
                        >
                          {isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            toggleHomeUserStatus(
                              hu.id,
                              isActive ? 'inactive' : 'active'
                            )
                          }
                        >
                          {isActive ? (
                            <>
                              <UserX className="w-3.5 h-3.5" />
                              Deactivate
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              Activate
                            </>
                          )}
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Add Home User"
        subtitle="Create a separate login account for a household member"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          {error && (
            <div className="rounded-[10px] border border-[#C93B3B]/30 bg-[#C93B3B]/10 px-3 py-2 text-xs text-[#C93B3B]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Full Name <span className="text-[#C93B3B]">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Jawed Khan"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Mobile Number <span className="text-[#C93B3B]">*</span>
            </label>
            <input
              type="tel"
              placeholder="e.g. 9876543210"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#252323] mb-1.5">
              Temporary Password <span className="text-[#C93B3B]">*</span>
            </label>
            <input
              type="password"
              placeholder="Minimum 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#EAEAEA] rounded-[10px] text-[#252323] focus:outline-none focus:border-[#252323]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setAddOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(shareUser)}
        onClose={() => setShareUser(null)}
        title="Share Login Instructions"
        subtitle="Send these credentials securely to your Home user"
      >
        {shareUser && (
          <div className="space-y-4">
            <div className="p-3.5 rounded-[10px] bg-[#F5F5F5] border border-[#EAEAEA] text-sm space-y-1.5">
              <p>
                <span className="text-[#666666]">Name:</span>{' '}
                <span className="font-medium text-[#252323]">
                  {shareUser.user.fullName}
                </span>
              </p>
              <p>
                <span className="text-[#666666]">Mobile:</span>{' '}
                <span className="font-medium text-[#252323]">
                  {shareUser.user.mobileNumber}
                </span>
              </p>
              <p>
                <span className="text-[#666666]">Password:</span>{' '}
                <span className="font-medium text-[#252323]">
                  {shareUser.password}
                </span>
              </p>
            </div>
            <div className="flex items-center justify-end gap-2.5">
              <Button variant="outline" onClick={handleCopyInstructions}>
                <Copy className="w-4 h-4" />
                {copied ? 'Copied!' : 'Copy Instructions'}
              </Button>
              <Button onClick={() => setShareUser(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
