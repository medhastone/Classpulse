'use client';

import React, { useState } from 'react';
import { ArrowRightLeft } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useApp } from '@/context/AppContext';
import type { Student } from '@/lib/types';

interface StudentTransferModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
}

export function StudentTransferModal({ open, onClose, student }: StudentTransferModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Transfer student to another batch"
      subtitle={
        student
          ? `Move ${student.fullName} (${student.rollNumber}) to a different class or batch.`
          : 'Select a new batch for this student.'
      }
    >
      {open && student && (
        <StudentTransferContent key={student.id} student={student} onClose={onClose} />
      )}
    </Modal>
  );
}

function StudentTransferContent({
  student,
  onClose,
}: {
  student: Student;
  onClose: () => void;
}) {
  const { batches, transferStudentBatch } = useApp();

  const otherBatches = batches.filter((b) => b.id !== student.batchId);
  const [targetBatchId, setTargetBatchId] = useState(otherBatches[0]?.id || '');
  const [saving, setSaving] = useState(false);

  const selectedBatch = batches.find((b) => b.id === targetBatchId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetBatchId) return;
    setSaving(true);
    const ok = await transferStudentBatch(student.id, targetBatchId);
    setSaving(false);
    if (ok) onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3.5 text-xs space-y-1">
        <p className="text-[#55655C] dark:text-[#9EB0A6]">Current batch</p>
        <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
          {student.batchName} · {student.classLevel}
        </p>
      </div>

      {otherBatches.length === 0 ? (
        <p className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 p-3.5 text-xs text-[#B86E00] dark:text-[#F0B44C]">
          No other batches exist yet. Create another batch first to transfer this student.
        </p>
      ) : (
        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Select new batch *
          </label>
          <select
            value={targetBatchId}
            onChange={(e) => setTargetBatchId(e.target.value)}
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          >
            {otherBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name} — {b.classLevel} ({b.startTime} – {b.endTime})
              </option>
            ))}
          </select>

          {selectedBatch && (
            <div className="mt-3 rounded-xl bg-[#ECF5F0]/70 dark:bg-[#1B2721] border border-[#CBE3D6] dark:border-[#25342C] p-3.5 text-xs space-y-1">
              <p className="font-semibold text-[#1E5C3D] dark:text-[#63C794]">
                New batch schedule &amp; teacher
              </p>
              <p className="text-[#202B25] dark:text-[#EDF3EF]">
                {selectedBatch.name} ({selectedBatch.subject})
              </p>
              <p className="text-[#55655C] dark:text-[#9EB0A6]">
                {selectedBatch.startTime} – {selectedBatch.endTime} ·{' '}
                {selectedBatch.scheduleDays.join(', ')}
                {selectedBatch.room ? ` · ${selectedBatch.room}` : ''}
              </p>
              <p className="text-[#55655C] dark:text-[#9EB0A6]">
                Assigned teacher: {selectedBatch.teacherName}
              </p>
            </div>
          )}
        </div>
      )}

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
          disabled={saving || otherBatches.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 min-h-[44px]"
        >
          <ArrowRightLeft className="h-4 w-4" />
          {saving ? 'Transferring...' : 'Confirm transfer'}
        </button>
      </div>
    </form>
  );
}
