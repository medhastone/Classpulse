'use client';

import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  CloudOff,
  FileEdit,
  Filter,
  History,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { useTeacherScope } from '@/components/views/teacher/TeacherHomeView';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { AttendanceCorrectionModal } from '@/components/modals/AttendanceCorrectionModal';
import type { AttendanceRecord, Batch } from '@/lib/types';
import { formatReadableDate, getOffsetDateISO, getTodayISO } from '@/lib/validation';

export function AttendanceHistoryPanel({
  records,
  batches,
  actorName,
  actorId,
  heading = 'Attendance History & Audit Log',
  subheading = 'Filter past attendance by date and batch, inspect who marked or corrected each record, and make authorized corrections.',
}: {
  records: AttendanceRecord[];
  batches: Batch[];
  actorName: string;
  actorId: string;
  heading?: string;
  subheading?: string;
}) {
  const { students, pendingSyncCount, syncOfflineAttendance, isOffline } = useApp();

  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [batchFilter, setBatchFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [onlyCorrected, setOnlyCorrected] = useState<boolean>(false);
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});
  const [editingRecord, setEditingRecord] = useState<AttendanceRecord | null>(null);
  const [syncing, setSyncing] = useState(false);

  const today = getTodayISO();
  const yesterday = getOffsetDateISO(-1);

  const studentRollMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of students) {
      map.set(s.id, s.rollNumber);
    }
    return map;
  }, [students]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...records]
      .sort((a, b) => {
        if (a.date !== b.date) return b.date.localeCompare(a.date);
        return (b.updatedAt || '').localeCompare(a.updatedAt || '');
      })
      .filter((r) => {
        if (dateFilter && r.date !== dateFilter) return false;
        if (batchFilter !== 'all' && r.batchId !== batchFilter) return false;
        if (statusFilter !== 'all' && r.status !== statusFilter) return false;
        if (onlyCorrected && !(r.correctionCount && r.correctionCount > 0)) return false;
        if (!q) return true;
        const roll = (r.studentRollNumber || studentRollMap.get(r.studentId) || '').toLowerCase();
        return (
          r.studentName.toLowerCase().includes(q) ||
          roll.includes(q) ||
          r.batchName.toLowerCase().includes(q) ||
          r.markedByName.toLowerCase().includes(q) ||
          r.date.includes(q)
        );
      });
  }, [records, search, dateFilter, batchFilter, statusFilter, onlyCorrected, studentRollMap]);

  const summaryStats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let corrected = 0;
    let pendingSync = 0;
    for (const r of filtered) {
      if (r.status === 'present') present++;
      else if (r.status === 'absent') absent++;
      else if (r.status === 'late') late++;
      if ((r.correctionCount || 0) > 0) corrected++;
      if (r.syncStatus === 'pending_sync') pendingSync++;
    }
    return { present, absent, late, corrected, pendingSync };
  }, [filtered]);

  const toggleExpandLog = (id: string) => {
    setExpandedLogIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSyncNow = async () => {
    setSyncing(true);
    await syncOfflineAttendance();
    setSyncing(false);
  };

  return (
    <div className="space-y-6">
      {heading && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
              {heading}
            </h2>
            {subheading && (
              <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">{subheading}</p>
            )}
          </div>
          {pendingSyncCount > 0 && (
            <button
              type="button"
              onClick={handleSyncNow}
              disabled={syncing || isOffline}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B86E00] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#9A5B00] disabled:opacity-50 cursor-pointer self-start"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              {syncing
                ? 'Syncing...'
                : `Sync ${pendingSyncCount} Offline Record${pendingSyncCount === 1 ? '' : 's'}`}
            </button>
          )}
        </div>
      )}

      {/* Filter Controls Card */}
      <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Student Search */}
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#55655C] dark:text-[#9EB0A6]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name or ID..."
              className="w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] pl-10 pr-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>

          {/* Batch Filter */}
          <div>
            <select
              aria-label="Filter by batch"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              className="w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            >
              <option value="all">All Batches ({batches.length})</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.subject})
                </option>
              ))}
            </select>
          </div>

          {/* Date Filter */}
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#55655C] dark:text-[#9EB0A6]" />
            <input
              type="date"
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] pl-10 pr-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            >
              <option value="all">All Statuses</option>
              <option value="present">Present Only</option>
              <option value="absent">Absent Only</option>
              <option value="late">Late Only</option>
            </select>
          </div>
        </div>

        {/* Quick Date & Correction Filters + Summary Counts */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E2E7E4] dark:border-[#25342C]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#55655C] dark:text-[#9EB0A6] flex items-center gap-1">
              <Filter className="h-3.5 w-3.5" /> Quick filters:
            </span>
            <button
              type="button"
              onClick={() => setDateFilter('')}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                dateFilter === ''
                  ? 'bg-[#26734D] text-white'
                  : 'bg-[#F7F8F6] dark:bg-[#101714] text-[#55655C] dark:text-[#9EB0A6] border border-[#E2E7E4] dark:border-[#25342C]'
              }`}
            >
              All Dates
            </button>
            <button
              type="button"
              onClick={() => setDateFilter(today)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                dateFilter === today
                  ? 'bg-[#26734D] text-white'
                  : 'bg-[#F7F8F6] dark:bg-[#101714] text-[#55655C] dark:text-[#9EB0A6] border border-[#E2E7E4] dark:border-[#25342C]'
              }`}
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setDateFilter(yesterday)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                dateFilter === yesterday
                  ? 'bg-[#26734D] text-white'
                  : 'bg-[#F7F8F6] dark:bg-[#101714] text-[#55655C] dark:text-[#9EB0A6] border border-[#E2E7E4] dark:border-[#25342C]'
              }`}
            >
              Yesterday
            </button>
            <button
              type="button"
              onClick={() => setOnlyCorrected((prev) => !prev)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                onlyCorrected
                  ? 'bg-[#B86E00] text-white'
                  : 'bg-[#F7F8F6] dark:bg-[#101714] text-[#55655C] dark:text-[#9EB0A6] border border-[#E2E7E4] dark:border-[#25342C]'
              }`}
            >
              Corrected Records Only
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold tabular-nums">
            <span className="text-[#202B25] dark:text-[#EDF3EF]">
              Showing: {filtered.length}
            </span>
            <span className="text-[#1E7A4C] dark:text-[#4BC485]">
              Present: {summaryStats.present}
            </span>
            <span className="text-[#C4332B] dark:text-[#F0726B]">
              Absent: {summaryStats.absent}
            </span>
            <span className="text-[#B86E00] dark:text-[#F0B44C]">
              Late: {summaryStats.late}
            </span>
            {summaryStats.corrected > 0 && (
              <span className="text-[#8C5400] dark:text-[#F0B44C]">
                Corrected: {summaryStats.corrected}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* History List */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={History}
          title="No attendance records match your filters"
          description="Try clearing the date or batch filter, or mark attendance for today's batches."
        />
      ) : (
        <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
          {filtered.map((rec) => {
            const roll = rec.studentRollNumber || studentRollMap.get(rec.studentId) || '—';
            const hasCorrections = Boolean(
              (rec.correctionCount && rec.correctionCount > 0) ||
                (rec.correctionLog && rec.correctionLog.length > 0) ||
                rec.lastCorrectedBy
            );
            const isExpanded = Boolean(expandedLogIds[rec.id]);

            return (
              <div key={rec.id} className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-[#202B25] dark:text-[#EDF3EF]">
                        {rec.studentName}
                      </p>
                      <span className="inline-flex items-center rounded-md bg-[#F7F8F6] dark:bg-[#101714] px-2 py-0.5 text-xs font-bold text-[#26734D] dark:text-[#69C996] border border-[#E2E7E4] dark:border-[#25342C]">
                        ID: {roll}
                      </span>
                      <span className="text-xs font-semibold text-[#55655C] dark:text-[#9EB0A6]">
                        · {rec.batchName}
                      </span>
                    </div>

                    {/* Audit Metadata Row: Date, Marking Time, Teacher Name & Teacher ID */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                      <span className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                        {formatReadableDate(rec.date)} ({rec.date})
                      </span>
                      {rec.arrivalTime && (
                        <span>· Arrival: {rec.arrivalTime}</span>
                      )}
                      <span className="inline-flex items-center gap-1">
                        · <UserCheck className="h-3.5 w-3.5 text-[#26734D]" />
                        Marked by <strong className="text-[#202B25] dark:text-[#EDF3EF]">{rec.markedByName}</strong>
                        {rec.markedById ? ` (ID: ${rec.markedById})` : ''}
                        {rec.markedAtTime ? ` at ${rec.markedAtTime}` : ''}
                      </span>
                    </div>
                  </div>

                  {/* Right Status Badges + Correct Button */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {rec.syncStatus === 'pending_sync' ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#FDF3E3] px-2.5 py-1 text-xs font-semibold text-[#B86E00] border border-[#F0D9AD]">
                        <CloudOff className="h-3.5 w-3.5" />
                        Waiting to sync
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#E9F5EE] dark:bg-[#1A3326] px-2 py-1 text-[11px] font-semibold text-[#1E7A4C] dark:text-[#69C996]">
                        <CheckCircle2 className="h-3 w-3" />
                        Saved
                      </span>
                    )}

                    <StatusText status={rec.status} />

                    <button
                      type="button"
                      onClick={() => setEditingRecord(rec)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] bg-[#F7F8F6] dark:bg-[#101714] px-3 py-1.5 text-xs font-semibold text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] hover:text-[#26734D] transition-colors cursor-pointer min-h-[34px]"
                    >
                      <FileEdit className="h-3.5 w-3.5" />
                      Correct
                    </button>
                  </div>
                </div>

                {/* Note & Parent Reply */}
                {(rec.note || rec.parentReply) && (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-xs">
                    {rec.note && (
                      <p className="text-[#55655C] dark:text-[#9EB0A6]">
                        <span className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">Note:</span>{' '}
                        {rec.note}
                      </p>
                    )}
                    {rec.parentReply && (
                      <p className="text-[#26734D] dark:text-[#63C794] font-medium">
                        Parent reply: “{rec.parentReply}”
                      </p>
                    )}
                  </div>
                )}

                {/* Correction Audit Trail Banner */}
                {hasCorrections && (
                  <div className="rounded-xl bg-[#FDF7EC] dark:bg-[#241C11] border border-[#F0D9AD] dark:border-[#4D3A1E] px-3.5 py-2.5 text-xs space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[#8C5400] dark:text-[#F0B44C]">
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        <span>
                          <strong>Edited record:</strong> Changed by{' '}
                          <strong>{rec.lastCorrectedBy || rec.markedByName}</strong>
                          {rec.lastCorrectedById ? ` (${rec.lastCorrectedById})` : ''}
                          {rec.lastCorrectedAt ? ` on ${rec.lastCorrectedAt}` : ''}
                          {rec.previousStatus
                            ? ` · ${rec.previousStatus.toUpperCase()} → ${rec.status.toUpperCase()}`
                            : ''}
                          {rec.lastCorrectionReason ? ` · Reason: “${rec.lastCorrectionReason}”` : ''}
                        </span>
                      </div>

                      {rec.correctionLog && rec.correctionLog.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleExpandLog(rec.id)}
                          className="text-xs font-bold text-[#26734D] dark:text-[#69C996] hover:underline cursor-pointer"
                        >
                          {isExpanded
                            ? 'Hide change history'
                            : `View history (${rec.correctionLog.length})`}
                        </button>
                      )}
                    </div>

                    {isExpanded && rec.correctionLog && rec.correctionLog.length > 0 && (
                      <ul className="space-y-1.5 pt-2 border-t border-[#F0D9AD]/60 dark:border-[#4D3A1E]">
                        {rec.correctionLog.map((line, idx) => (
                          <li
                            key={`${rec.id}_log_${idx}`}
                            className="text-[11px] text-[#55655C] dark:text-[#D5DFD9] flex items-center gap-1.5"
                          >
                            <Clock className="h-3 w-3 text-[#B86E00] shrink-0" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <AttendanceCorrectionModal
        open={Boolean(editingRecord)}
        onClose={() => setEditingRecord(null)}
        record={editingRecord}
        correctedByName={actorName}
        correctedById={actorId}
      />
    </div>
  );
}

export function TeacherHistoryView() {
  const { currentTeacher, myBatches, myAttendance } = useTeacherScope();

  return (
    <AttendanceHistoryPanel
      records={myAttendance}
      batches={myBatches}
      actorName={currentTeacher?.fullName || 'Teacher'}
      actorId={currentTeacher?.id || 'tch_priya'}
      heading="Attendance history"
      subheading="Filter past attendance by date and batch, review correction logs, or make authorized corrections."
    />
  );
}
