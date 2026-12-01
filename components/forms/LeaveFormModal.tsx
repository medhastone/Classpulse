'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useApp } from '@/context/AppContext';
import type { Student } from '@/lib/types';
import { getTodayISO, SCHEMA_LIMITS } from '@/lib/validation';

interface LeaveFormModalProps {
  open: boolean;
  onClose: () => void;
  availableStudents: Student[];
  defaultStudentId?: string;
}

export function LeaveFormModal({
  open,
  onClose,
  availableStudents,
  defaultStudentId,
}: LeaveFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request leave"
      subtitle="Inform the teacher ahead of time when a student will miss class."
    >
      {open && (
        <LeaveFormContent
          key={defaultStudentId || availableStudents[0]?.id || 'leave'}
          onClose={onClose}
          availableStudents={availableStudents}
          defaultStudentId={defaultStudentId}
        />
      )}
    </Modal>
  );
}

function LeaveFormContent({
  onClose,
  availableStudents,
  defaultStudentId,
}: {
  onClose: () => void;
  availableStudents: Student[];
  defaultStudentId?: string;
}) {
  const { submitLeaveRequest } = useApp();

  const [studentId, setStudentId] = useState(
    defaultStudentId || availableStudents[0]?.id || ''
  );
  const [fromDate, setFromDate] = useState(getTodayISO);
  const [toDate, setToDate] = useState(getTodayISO);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!studentId) {
      setError('Please select a student.');
      return;
    }
    if (toDate < fromDate) {
      setError('End date cannot be earlier than start date.');
      return;
    }
    if (reason.trim().length < SCHEMA_LIMITS.REASON_MIN) {
      setError('Please write a short reason for the leave.');
      return;
    }

    setSaving(true);
    const ok = await submitLeaveRequest({ studentId, fromDate, toDate, reason });
    setSaving(false);
    if (ok) onClose();
  };

  return (
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-[#C4332B] dark:text-[#F0726B]">
            {error}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Student *
          </label>
          <select
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          >
            <option value="">Select student</option>
            {availableStudents.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} — {s.batchName}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              From date *
            </label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                if (toDate < e.target.value) setToDate(e.target.value);
              }}
              required
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              To date *
            </label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              min={fromDate}
              required
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Reason for leave *
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={SCHEMA_LIMITS.REASON_MAX}
            placeholder="e.g. Fever, family function, or school exam."
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-4 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#F0F4F1] dark:hover:bg-[#25342C] min-h-[44px]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 min-h-[44px]"
          >
            {saving ? 'Sending...' : 'Submit leave request'}
          </button>
        </div>
      </form>
  );
}
