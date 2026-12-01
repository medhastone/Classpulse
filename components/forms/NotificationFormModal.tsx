'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useApp } from '@/context/AppContext';
import type { NotificationCategory } from '@/lib/types';
import { SCHEMA_LIMITS } from '@/lib/validation';

interface NotificationFormModalProps {
  open: boolean;
  onClose: () => void;
  defaultParentId?: string;
}

export function NotificationFormModal({
  open,
  onClose,
  defaultParentId,
}: NotificationFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send parent update"
      subtitle="Share class timings, test notices, or attendance follow-ups."
    >
      {open && (
        <NotificationFormContent
          key={defaultParentId || 'all'}
          onClose={onClose}
          defaultParentId={defaultParentId}
        />
      )}
    </Modal>
  );
}

function NotificationFormContent({
  onClose,
  defaultParentId,
}: {
  onClose: () => void;
  defaultParentId?: string;
}) {
  const { parents, students, sendNotification } = useApp();

  const [parentId, setParentId] = useState(defaultParentId || '');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('announcement');
  const [needsReply, setNeedsReply] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (title.trim().length < SCHEMA_LIMITS.TITLE_MIN) {
      setError('Please enter a short heading for this message.');
      return;
    }
    if (message.trim().length < SCHEMA_LIMITS.MESSAGE_MIN) {
      setError('Please write your message.');
      return;
    }

    const parent = parents.find((p) => p.id === parentId);
    const linkedStudent = parent ? students.find((s) => s.parentId === parent.id) : undefined;

    setSaving(true);
    const ok = await sendNotification({
      recipientRole: 'parent',
      recipientName: parent ? parent.fullName : 'All Parents',
      parentId: parent?.id || '',
      studentName: linkedStudent?.fullName || '',
      title,
      message,
      category,
      needsReply,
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
              Send to
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            >
              <option value="">All parents (Announcement)</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName} ({p.phone})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Message type
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as NotificationCategory)}
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            >
              <option value="announcement">Announcement</option>
              <option value="attendance">Attendance update</option>
              <option value="followup">Parent follow-up</option>
              <option value="leave">Leave update</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Subject *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={SCHEMA_LIMITS.TITLE_MAX}
            placeholder="e.g. Saturday Extra Maths Class Timing"
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
            Message *
          </label>
          <textarea
            rows={4}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={SCHEMA_LIMITS.MESSAGE_MAX}
            placeholder="Write a clear, short message for parents..."
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none"
          />
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={needsReply}
            onChange={(e) => setNeedsReply(e.target.checked)}
            className="h-4 w-4 rounded border-[#C6D0CA] text-[#26734D] focus:ring-[#26734D]"
          />
          <span className="text-sm text-[#202B25] dark:text-[#EDF3EF]">
            Ask parent for a confirmation reply
          </span>
        </label>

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
            {saving ? 'Sending...' : 'Send message'}
          </button>
        </div>
      </form>
  );
}
