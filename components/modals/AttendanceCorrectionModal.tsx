'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CloudOff,
  History,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { StatusText } from '@/components/ui/StatusText';
import { useApp } from '@/context/AppContext';
import type { AttendanceRecord, AttendanceStatus } from '@/lib/types';
import { formatReadableDate, getCurrentTimeLabel } from '@/lib/validation';

interface AttendanceCorrectionModalProps {
  open: boolean;
  onClose: () => void;
  record: AttendanceRecord | null;
  correctedByName: string;
  correctedById: string;
}

const QUICK_REASONS = [
  'Student arrived late due to school bus delay',
  'Marked absent by mistake during roll call',
  'Entered classroom late after school practical',
  'Parent informed prior medical appointment',
];

function AttendanceCorrectionContent({
  record,
  correctedByName,
  correctedById,
  onClose,
}: {
  record: AttendanceRecord;
  correctedByName: string;
  correctedById: string;
  onClose: () => void;
}) {
  const { correctAttendanceRecord, students } = useApp();
  const linkedStudent = students.find((s) => s.id === record.studentId);
  const rollNumber = record.studentRollNumber || linkedStudent?.rollNumber || '—';

  const [newStatus, setNewStatus] = useState<AttendanceStatus>(record.status);
  const [arrivalTime, setArrivalTime] = useState<string>(
    record.arrivalTime || getCurrentTimeLabel()
  );
  const [reason, setReason] = useState<string>('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSelectStatus = (status: AttendanceStatus) => {
    setNewStatus(status);
    if (status === 'absent') {
      setArrivalTime('');
    } else if (!arrivalTime) {
      setArrivalTime(getCurrentTimeLabel());
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (reason.trim().length < 3) {
      setError('Please enter a clear reason for this attendance correction.');
      return;
    }

    setSaving(true);
    const ok = await correctAttendanceRecord({
      recordId: record.id,
      newStatus,
      arrivalTime: newStatus === 'absent' ? '' : arrivalTime || getCurrentTimeLabel(),
      note: reason.trim(),
      reason: reason.trim(),
      correctedByName,
      correctedById,
    });
    setSaving(false);

    if (ok) {
      onClose();
    }
  };

  const auditLogs = record.correctionLog || [];

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Student & Session Summary Card */}
      <div className="rounded-xl border border-[#E2E8E4] dark:border-[#24332B] bg-[#F7F8F6] dark:bg-[#111915] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-base font-bold text-[#202B25] dark:text-[#EEF3EF]">
                {record.studentName}
              </span>
              <span className="inline-flex items-center rounded-md bg-white dark:bg-[#19231E] px-2 py-0.5 text-xs font-bold text-[#26734D] dark:text-[#69C996] border border-[#E2E8E4] dark:border-[#24332B]">
                ID: {rollNumber}
              </span>
              {record.syncStatus === 'pending_sync' && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[#FDF3E3] px-2 py-0.5 text-xs font-semibold text-[#B86E00]">
                  <CloudOff className="h-3 w-3" />
                  Waiting to sync
                </span>
              )}
            </div>
            <p className="mt-1 text-xs font-medium text-[#5A6B61] dark:text-[#9BAEA2]">
              {record.batchName} · {formatReadableDate(record.date)}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5A6B61] dark:text-[#9BAEA2]">
              Current Status
            </p>
            <div className="mt-1">
              <StatusText status={record.status} />
            </div>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#E2E8E4] dark:border-[#24332B] grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#5A6B61] dark:text-[#9BAEA2]">
          <div className="flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-[#26734D]" />
            <span>
              Originally marked by:{' '}
              <strong className="text-[#202B25] dark:text-[#EEF3EF]">
                {record.markedByName}
              </strong>{' '}
              {record.markedById ? `(${record.markedById})` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#26734D]" />
            <span>
              Marking time:{' '}
              <strong className="text-[#202B25] dark:text-[#EEF3EF]">
                {record.markedAtTime || record.arrivalTime || 'Recorded on save'}
              </strong>
            </span>
          </div>
        </div>
      </div>

      {/* Choose Corrected Status */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#5A6B61] dark:text-[#9BAEA2] mb-2">
          1. Select Corrected Attendance Status
        </label>
        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => handleSelectStatus('present')}
            className={`min-h-[48px] flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-all cursor-pointer ${
              newStatus === 'present'
                ? 'bg-[#26734D] text-white shadow-sm ring-2 ring-[#26734D]/30'
                : 'bg-[#F7F8F6] dark:bg-[#111915] text-[#202B25] dark:text-[#EEF3EF] border border-[#E2E8E4] dark:border-[#24332B] hover:border-[#26734D]'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Present
          </button>

          <button
            type="button"
            onClick={() => handleSelectStatus('absent')}
            className={`min-h-[48px] flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-all cursor-pointer ${
              newStatus === 'absent'
                ? 'bg-[#C4332B] text-white shadow-sm ring-2 ring-[#C4332B]/30'
                : 'bg-[#F7F8F6] dark:bg-[#111915] text-[#202B25] dark:text-[#EEF3EF] border border-[#E2E8E4] dark:border-[#24332B] hover:border-[#C4332B]'
            }`}
          >
            <XCircle className="h-4 w-4 shrink-0" />
            Absent
          </button>

          <button
            type="button"
            onClick={() => handleSelectStatus('late')}
            className={`min-h-[48px] flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition-all cursor-pointer ${
              newStatus === 'late'
                ? 'bg-[#B86E00] text-white shadow-sm ring-2 ring-[#B86E00]/30'
                : 'bg-[#F7F8F6] dark:bg-[#111915] text-[#202B25] dark:text-[#EEF3EF] border border-[#E2E8E4] dark:border-[#24332B] hover:border-[#B86E00]'
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" />
            Late
          </button>
        </div>
      </div>

      {/* Arrival Time (when Present or Late) */}
      {newStatus !== 'absent' && (
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-[#5A6B61] dark:text-[#9BAEA2] mb-1.5">
            Arrival Time
          </label>
          <input
            type="text"
            value={arrivalTime}
            onChange={(e) => setArrivalTime(e.target.value)}
            placeholder="e.g. 07:45 AM"
            className="w-full rounded-xl border border-[#E2E8E4] dark:border-[#24332B] bg-white dark:bg-[#111915] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EEF3EF] focus:border-[#26734D] focus:outline-none"
          />
        </div>
      )}

      {/* Mandatory Reason for Correction */}
      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-[#5A6B61] dark:text-[#9BAEA2] mb-1.5">
          2. Reason for Correction <span className="text-[#C4332B]">*</span>
        </label>
        <textarea
          rows={2}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Explain why this attendance record is being changed..."
          required
          className="w-full rounded-xl border border-[#E2E8E4] dark:border-[#24332B] bg-white dark:bg-[#111915] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EEF3EF] focus:border-[#26734D] focus:outline-none"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {QUICK_REASONS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setReason(preset)}
              className="rounded-lg border border-[#E2E8E4] dark:border-[#24332B] bg-[#F7F8F6] dark:bg-[#111915] px-2.5 py-1 text-xs font-medium text-[#5A6B61] dark:text-[#9BAEA2] hover:border-[#26734D] hover:text-[#202B25] dark:hover:text-[#EEF3EF] cursor-pointer"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-[#C4332B]/30 bg-[#FDECEB] px-3.5 py-2.5 text-xs font-semibold text-[#C4332B]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Audit Notice */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[#26734D]/25 bg-[#E6F2EC]/60 dark:bg-[#1E4D36]/20 p-3 text-xs text-[#202B25] dark:text-[#EEF3EF]">
        <ShieldCheck className="h-4 w-4 text-[#26734D] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold">Auditable change:</span> This correction will be recorded
          under <strong className="font-bold">{correctedByName}</strong> ({correctedById}) with the
          current date, time, and reason.
        </div>
      </div>

      {/* Previous Correction History */}
      <div className="rounded-xl border border-[#E2E8E4] dark:border-[#24332B] bg-white dark:bg-[#19231E] p-3.5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-bold uppercase tracking-wider text-[#5A6B61] dark:text-[#9BAEA2] flex items-center gap-1.5">
            <History className="h-3.5 w-3.5 text-[#26734D]" />
            Correction History ({auditLogs.length})
          </p>
          {record.lastCorrectedBy && (
            <span className="text-[11px] font-medium text-[#5A6B61] dark:text-[#9BAEA2]">
              Last changed by {record.lastCorrectedBy}
            </span>
          )}
        </div>
        {auditLogs.length === 0 ? (
          <p className="text-xs text-[#5A6B61] dark:text-[#9BAEA2]">
            No previous corrections recorded for this session.
          </p>
        ) : (
          <ul className="space-y-2 max-h-36 overflow-y-auto">
            {auditLogs.map((entry, index) => (
              <li
                key={`${index}_${entry.slice(0, 20)}`}
                className="rounded-lg bg-[#F7F8F6] dark:bg-[#111915] px-3 py-2 text-xs text-[#202B25] dark:text-[#EEF3EF] border border-[#E2E8E4] dark:border-[#24332B]"
              >
                {entry}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#E2E8E4] dark:border-[#24332B]">
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-[#E2E8E4] dark:border-[#24332B] px-4 py-2.5 text-sm font-semibold text-[#5A6B61] dark:text-[#9BAEA2] hover:bg-[#F7F8F6] dark:hover:bg-[#111915] cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1F5F3F] disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving correction...' : 'Save Correction'}
        </button>
      </div>
    </form>
  );
}

export function AttendanceCorrectionModal({
  open,
  onClose,
  record,
  correctedByName,
  correctedById,
}: AttendanceCorrectionModalProps) {
  if (!record) return null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Correct Attendance & Audit Log"
      subtitle="Update student attendance with an authorized reason. All changes are saved in the audit history."
    >
      <AttendanceCorrectionContent
        key={`${record.id}_${record.updatedAt || ''}`}
        record={record}
        correctedByName={correctedByName}
        correctedById={correctedById}
        onClose={onClose}
      />
    </Modal>
  );
}
