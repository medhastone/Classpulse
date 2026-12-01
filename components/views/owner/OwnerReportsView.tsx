'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { EmptyState } from '@/components/ui/EmptyState';
import { getOffsetDateISO } from '@/lib/validation';

export function OwnerReportsView() {
  const { batches, students, attendance, addToast } = useApp();

  const [batchFilter, setBatchFilter] = useState('all');
  const [rangeFilter, setRangeFilter] = useState<'7' | '30' | 'all'>('30');

  const filteredAttendance = useMemo(() => {
    const cutoff =
      rangeFilter === '7'
        ? getOffsetDateISO(-7)
        : rangeFilter === '30'
          ? getOffsetDateISO(-30)
          : '';

    return attendance.filter((a) => {
      if (batchFilter !== 'all' && a.batchId !== batchFilter) return false;
      if (cutoff && a.date < cutoff) return false;
      return true;
    });
  }, [attendance, batchFilter, rangeFilter]);

  const summary = useMemo(() => {
    const total = filteredAttendance.length;
    const present = filteredAttendance.filter((a) => a.status === 'present').length;
    const late = filteredAttendance.filter((a) => a.status === 'late').length;
    const absent = filteredAttendance.filter((a) => a.status === 'absent').length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { total, present, late, absent, rate };
  }, [filteredAttendance]);

  const batchSummary = useMemo(() => {
    return batches
      .filter((b) => batchFilter === 'all' || b.id === batchFilter)
      .map((batch) => {
        const recs = filteredAttendance.filter((a) => a.batchId === batch.id);
        const present = recs.filter((r) => r.status === 'present').length;
        const late = recs.filter((r) => r.status === 'late').length;
        const absent = recs.filter((r) => r.status === 'absent').length;
        const rate = recs.length > 0 ? Math.round(((present + late) / recs.length) * 100) : 0;
        return { batch, total: recs.length, present, late, absent, rate };
      });
  }, [batches, filteredAttendance, batchFilter]);

  const studentSummary = useMemo(() => {
    return students
      .filter((s) => batchFilter === 'all' || s.batchId === batchFilter)
      .map((student) => {
        const recs = filteredAttendance.filter((a) => a.studentId === student.id);
        const present = recs.filter((r) => r.status === 'present').length;
        const late = recs.filter((r) => r.status === 'late').length;
        const absent = recs.filter((r) => r.status === 'absent').length;
        const rate = recs.length > 0 ? Math.round(((present + late) / recs.length) * 100) : 0;
        return { student, total: recs.length, present, late, absent, rate };
      })
      .sort((a, b) => a.rate - b.rate);
  }, [students, filteredAttendance, batchFilter]);

  const handleDownloadCsv = () => {
    if (filteredAttendance.length === 0) {
      addToast('info', 'No attendance records to export');
      return;
    }

    const header = ['Date', 'Batch', 'Student', 'Status', 'Arrival Time', 'Marked By', 'Note'];
    const rows = filteredAttendance.map((r) => [
      r.date,
      r.batchName,
      r.studentName,
      r.status,
      r.arrivalTime,
      r.markedByName,
      r.note.replace(/"/g, '""'),
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `classpulse-attendance-report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    addToast('success', 'CSV report downloaded');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Reports
          </h2>
          <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
            Review attendance rates across batches and students, or export to CSV.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[44px] whitespace-nowrap"
        >
          <Download className="h-4 w-4" />
          Download CSV
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-[#ECEFE9] dark:bg-[#1A2620] p-1">
          {[
            { value: '7' as const, label: 'Last 7 days' },
            { value: '30' as const, label: 'Last 30 days' },
            { value: 'all' as const, label: 'All records' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRangeFilter(opt.value)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors min-h-[36px] ${
                rangeFilter === opt.value
                  ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                  : 'text-[#55655C] dark:text-[#9EB0A6]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter report by batch"
          value={batchFilter}
          onChange={(e) => setBatchFilter(e.target.value)}
          className="rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2 text-sm text-[#202B25] dark:text-[#EDF3EF] min-h-[44px]"
        >
          <option value="all">All batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </div>

      {filteredAttendance.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No attendance records for this period"
          description="Once teachers mark attendance for classes, batch and student attendance percentages will appear here."
        />
      ) : (
        <>
          {/* Summary KPI Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5">
              <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
                Overall attendance
              </p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#26734D] dark:text-[#63C794]">
                {summary.rate}%
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5">
              <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
                Present entries
              </p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#1E7A4C] dark:text-[#4BC485]">
                {summary.present}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5">
              <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">Late entries</p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#B86E00] dark:text-[#F0B44C]">
                {summary.late}
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5">
              <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
                Absent entries
              </p>
              <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#C4332B] dark:text-[#F0726B]">
                {summary.absent}
              </p>
            </div>
          </div>

          {/* Batch Performance Table */}
          <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] overflow-hidden">
            <div className="border-b border-[#E2E7E4] dark:border-[#25342C] px-5 py-4">
              <h3 className="font-display text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                Batch attendance summary
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E2E7E4] dark:border-[#25342C] text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
                    <th className="px-5 py-3">Batch</th>
                    <th className="px-5 py-3 text-right">Present</th>
                    <th className="px-5 py-3 text-right">Late</th>
                    <th className="px-5 py-3 text-right">Absent</th>
                    <th className="px-5 py-3 text-right">Attendance %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
                  {batchSummary.map((row) => (
                    <tr key={row.batch.id}>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                          {row.batch.name}
                        </p>
                        <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                          {row.batch.teacherName}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums">{row.present}</td>
                      <td className="px-5 py-3.5 text-right tabular-nums">{row.late}</td>
                      <td className="px-5 py-3.5 text-right tabular-nums">{row.absent}</td>
                      <td className="px-5 py-3.5 text-right font-semibold tabular-nums text-[#26734D] dark:text-[#63C794]">
                        {row.total > 0 ? `${row.rate}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Student Attendance Table */}
          <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] overflow-hidden">
            <div className="border-b border-[#E2E7E4] dark:border-[#25342C] px-5 py-4">
              <h3 className="font-display text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                Student attendance breakdown
              </h3>
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                Sorted with lower attendance first so you can contact parents early.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#E2E7E4] dark:border-[#25342C] text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Batch</th>
                    <th className="px-5 py-3 text-right">Present / Late</th>
                    <th className="px-5 py-3 text-right">Absent</th>
                    <th className="px-5 py-3 text-right">Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
                  {studentSummary.map((row) => (
                    <tr key={row.student.id}>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                          {row.student.fullName}
                        </p>
                        <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                          Parent: {row.student.parentName}
                        </p>
                      </td>
                      <td className="px-5 py-3.5 text-[#55655C] dark:text-[#9EB0A6]">
                        {row.student.batchName}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums">
                        {row.present + row.late}
                      </td>
                      <td className="px-5 py-3.5 text-right tabular-nums">{row.absent}</td>
                      <td
                        className={`px-5 py-3.5 text-right font-semibold tabular-nums ${
                          row.total > 0 && row.rate < 75
                            ? 'text-[#C4332B] dark:text-[#F0726B]'
                            : 'text-[#1E7A4C] dark:text-[#4BC485]'
                        }`}
                      >
                        {row.total > 0 ? `${row.rate}%` : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
