'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useApp } from '@/context/AppContext';
import type { FollowUpStatus, FollowUpTask } from '@/lib/types';
import { getTodayISO, SCHEMA_LIMITS } from '@/lib/validation';

interface FollowUpFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTask?: FollowUpTask | null;
}

export function FollowUpFormModal({ open, onClose, editingTask }: FollowUpFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTask ? 'Update parent follow-up' : 'Add parent follow-up'}
      subtitle="Track parent phone calls for repeated absences or late arrivals."
    >
      {open && (
        <FollowUpFormContent
          key={editingTask?.id || 'new'}
          onClose={onClose}
          editingTask={editingTask}
        />
      )}
    </Modal>
  );
}

function FollowUpFormContent({
  onClose,
  editingTask,
}: {
  onClose: () => void;
  editingTask?: FollowUpTask | null;
}) {
  const { students, teachers, saveFollowUp } = useApp();

  const [studentId, setStudentId] = useState(editingTask?.studentId ?? students[0]?.id ?? '');
  const [teacherId, setTeacherId] = useState(editingTask?.teacherId ?? teachers[0]?.id ?? '');
  const [reason, setReason] = useState(editingTask?.reason || '');
  const [status, setStatus] = useState<FollowUpStatus>(editingTask?.status || 'open');
  const [outcomeNote, setOutcomeNote] = useState(editingTask?.outcomeNote || '');
  const [dueDate, setDueDate] = useState(editingTask?.dueDate || getTodayISO());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!studentId) {
      setError('Please select a student.');
      return;
    }
    if (reason.trim().length < SCHEMA_LIMITS.REASON_MIN) {
      setError('Please enter why this parent needs a follow-up.');
      return;
    }

    setSaving(true);
    const ok = await saveFollowUp({
      id: editingTask?.id,
      studentId,
      teacherId,
      reason,
      status,
      outcomeNote,
      dueDate,
    });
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Student *
            </label>
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              disabled={Boolean(editingTask)}
              required
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px] disabled:opacity-65"
            >
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.batchName})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Assigned teacher / staff
            </label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            >
              <option value="">Institute Owner</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Follow-up date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              required
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as FollowUpStatus)}
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            >
              <option value="open">Needs call</option>
              <option value="contacted">Contacted</option>
              <option value="resolved">Completed</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Reason *
          </label>
          <textarea
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={SCHEMA_LIMITS.FOLLOWUP_REASON_MAX}
            disabled={Boolean(editingTask)}
            placeholder="e.g. Absent for two classes without leave notice."
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none disabled:opacity-65"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Call notes / outcome
          </label>
          <textarea
            rows={3}
            value={outcomeNote}
            onChange={(e) => setOutcomeNote(e.target.value)}
            maxLength={SCHEMA_LIMITS.REASON_MAX}
            placeholder="Record what the parent shared on the call..."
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
            {saving ? 'Saving...' : editingTask ? 'Save update' : 'Add follow-up'}
          </button>
        </div>
      </form>
  );
}
