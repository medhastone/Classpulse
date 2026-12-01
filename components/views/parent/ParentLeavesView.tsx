'use client';

import React, { useMemo, useState } from 'react';
import { CalendarPlus, FileText, Trash2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useParentScope } from '@/components/views/parent/ParentHomeView';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { LeaveFormModal } from '@/components/forms/LeaveFormModal';
import type { LeaveRequest } from '@/lib/types';
import { formatReadableDate } from '@/lib/validation';

export function ParentLeavesView() {
  const { deleteLeaveRequest } = useApp();
  const { myChildren, myLeaves } = useParentScope();

  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleting, setDeleting] = useState<LeaveRequest | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filtered = useMemo(() => {
    return myLeaves.filter((l) => statusFilter === 'all' || l.status === statusFilter);
  }, [myLeaves, statusFilter]);

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    await deleteLeaveRequest(deleting.id);
    setDeleteLoading(false);
    setDeleting(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Leave requests
          </h2>
          <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
            Inform teachers ahead of time when your child cannot attend class.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] min-h-[44px] whitespace-nowrap"
        >
          <CalendarPlus className="h-4 w-4" />
          New leave request
        </button>
      </div>

      <div className="inline-flex rounded-xl bg-[#ECEFE9] dark:bg-[#1A2620] p-1">
        {[
          { value: 'all', label: 'All' },
          { value: 'pending', label: 'Pending' },
          { value: 'approved', label: 'Approved' },
          { value: 'rejected', label: 'Declined' },
        ].map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => setStatusFilter(f.value)}
            className={`rounded-lg px-3.5 py-1.5 text-sm font-medium min-h-[36px] ${
              statusFilter === f.value
                ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                : 'text-[#55655C] dark:text-[#9EB0A6]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No leave requests yet"
          description="Submit a leave request anytime your child needs to miss a class."
          actionLabel="Request leave"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((leave) => (
            <div
              key={leave.id}
              className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 space-y-2.5"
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
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <StatusText status={leave.status} />
                  {leave.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => setDeleting(leave)}
                      aria-label="Cancel leave request"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-[#55655C] hover:bg-red-50 hover:text-[#C4332B] dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm text-[#202B25] dark:text-[#EDF3EF]">{leave.reason}</p>

              {leave.reviewedByName && (
                <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                  Response from {leave.reviewedByName}: {leave.reviewNote || 'No additional note.'}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <LeaveFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        availableStudents={myChildren}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Cancel leave request?"
        description={`Remove the pending leave request for ${deleting?.studentName}?`}
        confirmLabel="Cancel request"
      />
    </div>
  );
}
