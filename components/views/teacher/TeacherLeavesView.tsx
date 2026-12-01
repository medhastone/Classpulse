'use client';

import React, { useMemo, useState } from 'react';
import { Check, FileText, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useTeacherScope } from '@/components/views/teacher/TeacherHomeView';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatReadableDate } from '@/lib/validation';

export function TeacherLeavesView() {
  const { reviewLeaveRequest } = useApp();
  const { currentTeacher, myLeaves } = useTeacherScope();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myLeaves.filter((l) => {
      if (statusFilter !== 'all' && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        l.studentName.toLowerCase().includes(q) ||
        l.parentName.toLowerCase().includes(q) ||
        l.reason.toLowerCase().includes(q)
      );
    });
  }, [myLeaves, search, statusFilter]);

  const handleDecision = async (leaveId: string, decision: 'approved' | 'rejected') => {
    setBusyId(leaveId);
    await reviewLeaveRequest(
      leaveId,
      decision,
      currentTeacher?.fullName || 'Teacher',
      notes[leaveId] || ''
    );
    setBusyId(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
          Leave requests
        </h2>
        <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
          Approve or decline parent leave requests. Parents are informed automatically.
        </p>
      </div>

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search student, parent, or reason..."
        filters={[
          { value: 'all', label: 'All' },
          { value: 'pending', label: 'Pending' },
          { value: 'approved', label: 'Approved' },
          { value: 'rejected', label: 'Declined' },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No leave requests"
          description="When parents submit leave requests for students in your batches, they will appear here for review."
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((leave) => (
            <div
              key={leave.id}
              className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                    {leave.studentName}{' '}
                    <span className="font-normal text-sm text-[#55655C] dark:text-[#9EB0A6]">
                      · {leave.batchName}
                    </span>
                  </h3>
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                    {formatReadableDate(leave.fromDate)}
                    {leave.toDate !== leave.fromDate ? ` to ${formatReadableDate(leave.toDate)}` : ''}
                    {' · '}Requested by {leave.parentName}
                  </p>
                </div>
                <StatusText status={leave.status} />
              </div>

              <p className="text-sm text-[#202B25] dark:text-[#EDF3EF] leading-relaxed">
                {leave.reason}
              </p>

              {leave.status === 'pending' ? (
                <div className="pt-2 border-t border-[#E2E7E4] dark:border-[#25342C] flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={notes[leave.id] || ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [leave.id]: e.target.value }))}
                    placeholder="Optional note for parent (e.g. Collect homework tomorrow)..."
                    className="flex-1 rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2 text-sm text-[#202B25] dark:text-[#EDF3EF] min-h-[42px]"
                  />
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === leave.id}
                      onClick={() => handleDecision(leave.id, 'approved')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#26734D] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-50 min-h-[42px]"
                    >
                      <Check className="h-4 w-4" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busyId === leave.id}
                      onClick={() => handleDecision(leave.id, 'rejected')}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 dark:border-red-900/50 px-4 py-2 text-sm font-medium text-[#C4332B] hover:bg-red-50 dark:hover:bg-red-950/30 disabled:opacity-50 min-h-[42px]"
                    >
                      <X className="h-4 w-4" />
                      Decline
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                  Reviewed by {leave.reviewedByName}
                  {leave.reviewNote ? ` · Note: ${leave.reviewNote}` : ''}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
