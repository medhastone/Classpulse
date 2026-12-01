'use client';

import React, { useState } from 'react';
import { KeyRound, RefreshCw, ShieldCheck, UserPlus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useApp } from '@/context/AppContext';
import type { ParentRecord, PreferredChannel } from '@/lib/types';
import {
  formatIndianPhone,
  isValidEmail,
  isValidIndianPhone,
  SCHEMA_LIMITS,
} from '@/lib/validation';

interface ParentFormModalProps {
  open: boolean;
  onClose: () => void;
  editingParent?: ParentRecord | null;
}

export function ParentFormModal({ open, onClose, editingParent }: ParentFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingParent ? 'Edit parent & authorized guardians' : 'Add parent or guardian'}
      subtitle="Link one or more children, add a second authorized guardian if required, and manage notification preferences."
    >
      {open && (
        <ParentFormContent
          key={editingParent?.id || 'new'}
          onClose={onClose}
          editingParent={editingParent}
        />
      )}
    </Modal>
  );
}

function ParentFormContent({
  onClose,
  editingParent,
}: {
  onClose: () => void;
  editingParent?: ParentRecord | null;
}) {
  const { saveParent, students } = useApp();

  const initialLinkedIds = editingParent
    ? students.filter((s) => s.parentId === editingParent.id).map((s) => s.id)
    : [];

  const [fullName, setFullName] = useState(editingParent?.fullName ?? '');
  const [phone, setPhone] = useState(editingParent?.phone ?? '');
  const [email, setEmail] = useState(editingParent?.email ?? '');
  const [relation, setRelation] = useState(editingParent?.relation ?? 'Mother');
  const [preferredChannel, setPreferredChannel] = useState<PreferredChannel>(
    editingParent?.preferredChannel ?? 'whatsapp'
  );
  const [showSecondGuardian, setShowSecondGuardian] = useState(
    Boolean(editingParent?.secondaryGuardianName || editingParent?.secondaryGuardianPhone)
  );
  const [secondaryGuardianName, setSecondaryGuardianName] = useState(
    editingParent?.secondaryGuardianName ?? ''
  );
  const [secondaryGuardianPhone, setSecondaryGuardianPhone] = useState(
    editingParent?.secondaryGuardianPhone ?? ''
  );
  const [secondaryGuardianRelation, setSecondaryGuardianRelation] = useState(
    editingParent?.secondaryGuardianRelation || 'Father'
  );
  const [linkedStudentIds, setLinkedStudentIds] = useState<string[]>(initialLinkedIds);
  const [regenerateInvite, setRegenerateInvite] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleStudent = (studentId: string) => {
    setLinkedStudentIds((prev) =>
      prev.includes(studentId) ? prev.filter((id) => id !== studentId) : [...prev, studentId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < SCHEMA_LIMITS.FULL_NAME_MIN) {
      setError('Please enter the primary parent or guardian’s full name.');
      return;
    }
    if (!isValidIndianPhone(phone)) {
      setError(
        'Please enter a valid 10-digit Indian mobile number starting with 6, 7, 8, or 9 (e.g. +91 98221 77412).'
      );
      return;
    }
    if (!isValidEmail(email)) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (
      showSecondGuardian &&
      secondaryGuardianPhone.trim() &&
      !isValidIndianPhone(secondaryGuardianPhone)
    ) {
      setError('Please enter a valid 10-digit Indian mobile number for the second authorized guardian.');
      return;
    }

    setSaving(true);
    const ok = await saveParent({
      id: editingParent?.id,
      fullName,
      phone: formatIndianPhone(phone),
      email,
      relation,
      preferredChannel,
      secondaryGuardianName: showSecondGuardian ? secondaryGuardianName : '',
      secondaryGuardianPhone:
        showSecondGuardian && secondaryGuardianPhone.trim()
          ? formatIndianPhone(secondaryGuardianPhone)
          : '',
      secondaryGuardianRelation:
        showSecondGuardian && secondaryGuardianName.trim() ? secondaryGuardianRelation : '',
      linkedStudentIds,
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
          Primary parent / guardian full name *
        </label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          maxLength={SCHEMA_LIMITS.FULL_NAME_MAX}
          placeholder="e.g. Sunita Sharma"
          required
          className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Mobile number (India) *
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={SCHEMA_LIMITS.PHONE_MAX}
            placeholder="+91 98221 77412"
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px] tabular-nums"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Relation *
          </label>
          <select
            value={relation}
            onChange={(e) => setRelation(e.target.value)}
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          >
            <option value="Mother">Mother</option>
            <option value="Father">Father</option>
            <option value="Guardian">Guardian</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
          Email address (optional)
        </label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          maxLength={SCHEMA_LIMITS.EMAIL_MAX}
          placeholder="parent@example.com"
          className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
        />
      </div>

      {/* Second Authorized Guardian */}
      <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF]">
            <ShieldCheck className="h-4 w-4 text-[#26734D] dark:text-[#63C794]" />
            <span>Additional authorized guardian (optional)</span>
          </div>
          <button
            type="button"
            onClick={() => setShowSecondGuardian((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
          >
            <UserPlus className="h-3.5 w-3.5" />
            {showSecondGuardian ? 'Hide second guardian' : 'Add second guardian'}
          </button>
        </div>

        {showSecondGuardian && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-[#55655C] dark:text-[#9EB0A6] mb-1">
                Guardian name
              </label>
              <input
                type="text"
                value={secondaryGuardianName}
                onChange={(e) => setSecondaryGuardianName(e.target.value)}
                maxLength={SCHEMA_LIMITS.FULL_NAME_MAX}
                placeholder="e.g. Anil Sharma"
                className="w-full rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[40px]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#55655C] dark:text-[#9EB0A6] mb-1">
                Relation
              </label>
              <select
                value={secondaryGuardianRelation}
                onChange={(e) => setSecondaryGuardianRelation(e.target.value)}
                className="w-full rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[40px]"
              >
                <option value="Father">Father</option>
                <option value="Mother">Mother</option>
                <option value="Guardian">Guardian</option>
                <option value="Grandparent">Grandparent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#55655C] dark:text-[#9EB0A6] mb-1">
                Mobile number
              </label>
              <input
                type="tel"
                value={secondaryGuardianPhone}
                onChange={(e) => setSecondaryGuardianPhone(e.target.value)}
                maxLength={SCHEMA_LIMITS.PHONE_MAX}
                placeholder="+91 98221 88104"
                className="w-full rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[40px] tabular-nums"
              />
            </div>
          </div>
        )}
      </div>

      {/* Multi-Child Linking */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF]">
            Linked children ({linkedStudentIds.length} selected)
          </label>
          <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
            Link one parent to multiple children
          </span>
        </div>
        {students.length === 0 ? (
          <p className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-xs text-[#55655C] dark:text-[#9EB0A6]">
            No students added yet. You can also link a parent when adding a student.
          </p>
        ) : (
          <div className="max-h-40 overflow-y-auto rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
            {students.map((student) => {
              const checked = linkedStudentIds.includes(student.id);
              const otherParent =
                student.parentId && student.parentId !== editingParent?.id
                  ? student.parentName
                  : null;
              return (
                <label
                  key={student.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-sm cursor-pointer hover:bg-[#ECF5F0]/50 dark:hover:bg-[#1B2721]"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleStudent(student.id)}
                      className="h-4 w-4 rounded border-[#E2E7E4] text-[#26734D] focus:ring-[#26734D]"
                    />
                    <div className="min-w-0">
                      <p className="font-medium text-[#202B25] dark:text-[#EDF3EF] truncate">
                        {student.fullName}
                      </p>
                      <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        {student.batchName} · ID {student.rollNumber}
                        {otherParent ? ` · Currently linked to ${otherParent}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-[#55655C] dark:text-[#9EB0A6] shrink-0">
                    {student.classLevel}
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
            <span>Parent login &amp; secure invitation</span>
          </div>
          {editingParent?.inviteCode && (
            <span className="font-mono text-xs font-semibold text-[#202B25] dark:text-[#EDF3EF] bg-white dark:bg-[#101714] px-2.5 py-1 rounded-lg border border-[#E2E7E4] dark:border-[#25342C]">
              {editingParent.inviteCode}
            </span>
          )}
        </div>
        <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
          {editingParent
            ? 'Share this invitation code and registered mobile number with the parent so they can view their linked children’s attendance.'
            : 'A secure parent invitation code (PAR-XXXXXX) will be generated automatically when you save.'}
        </p>
        {editingParent && (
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
          Notification preference
        </label>
        <div className="inline-flex rounded-xl bg-[#ECEFE9] dark:bg-[#101714] p-1">
          {[
            { value: 'whatsapp' as const, label: 'WhatsApp' },
            { value: 'sms' as const, label: 'SMS' },
            { value: 'app' as const, label: 'App alert' },
          ].map((ch) => (
            <button
              key={ch.value}
              type="button"
              onClick={() => setPreferredChannel(ch.value)}
              className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors min-h-[36px] ${
                preferredChannel === ch.value
                  ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                  : 'text-[#55655C] dark:text-[#9EB0A6]'
              }`}
            >
              {ch.label}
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
          {saving ? 'Saving...' : editingParent ? 'Save changes' : 'Add parent'}
        </button>
      </div>
    </form>
  );
}
