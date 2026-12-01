'use client';

import React, { useState } from 'react';
import { KeyRound, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useApp } from '@/context/AppContext';
import type { Teacher } from '@/lib/types';
import {
  formatIndianPhone,
  isValidEmail,
  isValidIndianPhone,
  SCHEMA_LIMITS,
} from '@/lib/validation';

interface TeacherFormModalProps {
  open: boolean;
  onClose: () => void;
  editingTeacher?: Teacher | null;
}

export function TeacherFormModal({ open, onClose, editingTeacher }: TeacherFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingTeacher ? 'Edit teacher & batch access' : 'Add teacher or staff'}
      subtitle="Assign batches and generate a secure invitation code so the teacher can sign in."
    >
      {open && (
        <TeacherFormContent
          key={editingTeacher?.id || 'new'}
          onClose={onClose}
          editingTeacher={editingTeacher}
        />
      )}
    </Modal>
  );
}

function TeacherFormContent({
  onClose,
  editingTeacher,
}: {
  onClose: () => void;
  editingTeacher?: Teacher | null;
}) {
  const { saveTeacher, batches } = useApp();

  const initialAssignedBatchIds = editingTeacher
    ? batches.filter((b) => b.teacherId === editingTeacher.id).map((b) => b.id)
    : [];

  const [fullName, setFullName] = useState(editingTeacher?.fullName ?? '');
  const [phone, setPhone] = useState(editingTeacher?.phone ?? '');
  const [email, setEmail] = useState(editingTeacher?.email ?? '');
  const [subjectsText, setSubjectsText] = useState(
    editingTeacher ? editingTeacher.subjects.join(', ') : ''
  );
  const [assignedBatchIds, setAssignedBatchIds] = useState<string[]>(initialAssignedBatchIds);
  const [status, setStatus] = useState<'active' | 'inactive'>(editingTeacher?.status ?? 'active');
  const [regenerateInvite, setRegenerateInvite] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleBatch = (batchId: string) => {
    setAssignedBatchIds((prev) =>
      prev.includes(batchId) ? prev.filter((id) => id !== batchId) : [...prev, batchId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < SCHEMA_LIMITS.FULL_NAME_MIN) {
      setError('Please enter the teacher’s full name.');
      return;
    }
    if (!isValidIndianPhone(phone)) {
      setError(
        'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (e.g. +91 98231 55210).'
      );
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }
    const subjects = subjectsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (subjects.length === 0) {
      setError('Please enter at least one subject (e.g. Mathematics, Physics).');
      return;
    }

    setSaving(true);
    const ok = await saveTeacher({
      id: editingTeacher?.id,
      fullName,
      phone: formatIndianPhone(phone),
      email,
      subjects,
      status,
      assignedBatchIds,
      regenerateInvite,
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

      <div>
        <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
          Full name *
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          maxLength={SCHEMA_LIMITS.FULL_NAME_MAX}
          placeholder="e.g. Priya Deshmukh"
          required
          className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Mobile number *
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={SCHEMA_LIMITS.PHONE_MAX}
            placeholder="+91 98231 55210"
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Email (optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={SCHEMA_LIMITS.EMAIL_MAX}
            placeholder="teacher@institute.in"
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
          Subjects taught (separated by commas) *
        </label>
        <input
          type="text"
          value={subjectsText}
          onChange={(e) => setSubjectsText(e.target.value)}
          placeholder="e.g. Mathematics, Physics"
          required
          className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF]">
            Assigned batches ({assignedBatchIds.length} selected)
          </label>
          <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
            Teacher can only access selected batches
          </span>
        </div>
        {batches.length === 0 ? (
          <p className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-xs text-[#55655C] dark:text-[#9EB0A6]">
            No batches created yet. You can assign batches later from Classes &amp; Batches.
          </p>
        ) : (
          <div className="max-h-40 overflow-y-auto rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
            {batches.map((batch) => {
              const checked = assignedBatchIds.includes(batch.id);
              const otherTeacher =
                batch.teacherId && batch.teacherId !== editingTeacher?.id
                  ? batch.teacherName
                  : null;
              return (
                <label
                  key={batch.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm cursor-pointer hover:bg-[#ECF5F0]/50 dark:hover:bg-[#1B2721]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleBatch(batch.id)}
                      className="h-4 w-4 rounded border-[#E2E7E4] text-[#26734D] focus:ring-[#26734D]"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-[#202B25] dark:text-[#EDF3EF] truncate">
                        {batch.name}
                      </p>
                      <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        {batch.startTime} – {batch.endTime}
                        {otherTeacher ? ` · Currently with ${otherTeacher}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[#55655C] dark:text-[#9EB0A6] shrink-0">
                    {batch.classLevel}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      <div className="rounded-xl bg-[#ECF5F0]/70 dark:bg-[#1B2721] border border-[#CBE3D6] dark:border-[#25342C] p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#1E5C3D] dark:text-[#63C794]">
            <KeyRound className="h-3.5 w-3.5" />
            <span>Teacher login &amp; secure invitation</span>
          </div>
          {editingTeacher?.inviteCode && (
            <span className="font-mono text-xs font-semibold text-[#202B25] dark:text-[#EDF3EF] bg-white dark:bg-[#101714] px-2.5 py-1 rounded-lg border border-[#E2E7E4] dark:border-[#25342C]">
              {editingTeacher.inviteCode}
            </span>
          )}
        </div>
        <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
          {editingTeacher
            ? 'Share this invitation code and mobile number with the teacher so they can activate their account on the sign-up screen.'
            : 'A secure teacher invitation code (TCH-XXXXXX) will be created automatically when you save.'}
        </p>
        {editingTeacher && (
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={regenerateInvite}
              onChange={(e) => setRegenerateInvite(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[#E2E7E4] text-[#26734D]"
            />
            <RefreshCw className="h-3 w-3 text-[#55655C]" />
            Generate a new invitation code
          </label>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
          Account status
        </label>
        <div className="inline-flex rounded-xl bg-[#ECEFE9] dark:bg-[#101714] p-1">
          {(['active', 'inactive'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatus(st)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium capitalize transition-colors min-h-[36px] ${
                status === st
                  ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                  : 'text-[#55655C] dark:text-[#9EB0A6]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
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
          {saving ? 'Saving...' : editingTeacher ? 'Save changes' : 'Add teacher'}
        </button>
      </div>
    </form>
  );
}
