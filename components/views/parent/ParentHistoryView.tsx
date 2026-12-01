'use client';

import React, { useMemo, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { useParentScope } from '@/components/views/parent/ParentHomeView';
import { SearchFilterBar } from '@/components/ui/SearchFilterBar';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatReadableDate } from '@/lib/validation';

export function ParentHistoryView() {
  const { myChildren, myAttendance } = useParentScope();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [childFilter, setChildFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myAttendance.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (childFilter !== 'all' && r.studentId !== childFilter) return false;
      if (!q) return true;
      return (
        r.studentName.toLowerCase().includes(q) ||
        r.batchName.toLowerCase().includes(q) ||
        r.date.includes(q)
      );
    });
  }, [myAttendance, search, statusFilter, childFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
          Attendance history
        </h2>
        <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
          Review past classes, recorded arrival times, and teacher notes.
        </p>
      </div>

      <SearchFilterBar
        search={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search date, batch, or child..."
        filters={[
          { value: 'all', label: 'All' },
          { value: 'present', label: 'Present' },
          { value: 'late', label: 'Late' },
          { value: 'absent', label: 'Absent' },
        ]}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        rightSlot={
          myChildren.length > 1 ? (
            <select
              aria-label="Filter by child"
              value={childFilter}
              onChange={(e) => setChildFilter(e.target.value)}
              className="rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2 text-sm text-[#202B25] dark:text-[#EDF3EF] min-h-[44px]"
            >
              <option value="all">All children</option>
              {myChildren.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          ) : undefined
        }
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No attendance records found"
          description="Past attendance records will appear here once classes are marked."
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
          {filtered.map((rec) => (
            <div
              key={rec.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-4"
            >
              <div>
                <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                  {rec.studentName}{' '}
                  <span className="font-normal text-[#55655C] dark:text-[#9EB0A6]">
                    · {rec.batchName}
                  </span>
                </p>
                <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                  {formatReadableDate(rec.date)}
                  {rec.arrivalTime ? ` · Arrived at ${rec.arrivalTime}` : ''}
                </p>
                {rec.note && (
                  <p className="mt-1 text-xs text-[#55655C] dark:text-[#9EB0A6]">Note: {rec.note}</p>
                )}
              </div>
              <StatusText status={rec.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
