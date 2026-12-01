'use client';

import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useApp } from '@/context/AppContext';
import type { Batch } from '@/lib/types';
import { SCHEMA_LIMITS, WEEK_DAYS } from '@/lib/validation';

interface BatchFormModalProps {
  open: boolean;
  onClose: () => void;
  editingBatch?: Batch | null;
}

export function BatchFormModal({ open, onClose, editingBatch }: BatchFormModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingBatch ? 'Edit batch' : 'Create class or batch'}
      subtitle="Set timings, days, room, and assigned teacher."
    >
      {open && (
        <BatchFormContent
          key={editingBatch?.id || 'new'}
          onClose={onClose}
          editingBatch={editingBatch}
        />
      )}
    </Modal>
  );
}

function BatchFormContent({
  onClose,
  editingBatch,
}: {
  onClose: () => void;
  editingBatch?: Batch | null;
}) {
  const { teachers, saveBatch } = useApp();

  const [name, setName] = useState(editingBatch?.name || '');
  const [subject, setSubject] = useState(editingBatch?.subject || '');
  const [classLevel, setClassLevel] = useState(editingBatch?.classLevel || 'Class 10');
  const [scheduleDays, setScheduleDays] = useState<string[]>(
    editingBatch?.scheduleDays || ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  );
  const [startTime, setStartTime] = useState(editingBatch?.startTime || '04:00 PM');
  const [endTime, setEndTime] = useState(editingBatch?.endTime || '05:30 PM');
  const [room, setRoom] = useState(editingBatch?.room ?? 'Room 101');
  const [teacherId, setTeacherId] = useState(editingBatch?.teacherId ?? teachers[0]?.id ?? '');
  const [status, setStatus] = useState<'active' | 'paused'>(editingBatch?.status || 'active');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleDay = (day: string) => {
    setScheduleDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < 2) {
      setError('Please enter a batch name (e.g. Class 10 Science Morning).');
      return;
    }
    if (subject.trim().length < 2) {
      setError('Please enter the subject.');
      return;
    }
    if (scheduleDays.length === 0) {
      setError('Please choose at least one class day.');
      return;
    }

    setSaving(true);
    const ok = await saveBatch({
      id: editingBatch?.id,
      name,
      subject,
      classLevel,
      scheduleDays,
      startTime,
      endTime,
      room,
      teacherId,
      status,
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
            Batch name *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={SCHEMA_LIMITS.FULL_NAME_MAX}
            placeholder="e.g. Class 10 Science Morning"
            required
            className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Subject *
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={SCHEMA_LIMITS.SUBJECT_MAX}
              placeholder="e.g. Mathematics"
              required
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Class / Standard *
            </label>
            <input
              type="text"
              value={classLevel}
              onChange={(e) => setClassLevel(e.target.value)}
              maxLength={SCHEMA_LIMITS.CLASS_LEVEL_MAX}
              placeholder="e.g. Class 10"
              required
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-2">
            Class days *
          </label>
          <div className="flex flex-wrap gap-2">
            {WEEK_DAYS.map((day) => {
              const selected = scheduleDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium border transition-colors min-h-[40px] ${
                    selected
                      ? 'bg-[#26734D] text-white border-[#26734D]'
                      : 'bg-white dark:bg-[#101714] text-[#55655C] dark:text-[#9EB0A6] border-[#E2E7E4] dark:border-[#25342C] hover:border-[#26734D]'
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Start time *
            </label>
            <input
              type="text"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              maxLength={SCHEMA_LIMITS.TIME_MAX}
              placeholder="04:00 PM"
              required
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              End time *
            </label>
            <input
              type="text"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              maxLength={SCHEMA_LIMITS.TIME_MAX}
              placeholder="05:30 PM"
              required
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Room number (optional)
            </label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              maxLength={SCHEMA_LIMITS.ROOM_MAX}
              placeholder="Room 101"
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Assigned teacher
            </label>
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
            >
              <option value="">Unassigned</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
              Status
            </label>
            <div className="inline-flex rounded-xl bg-[#ECEFE9] dark:bg-[#101714] p-1">
              {[
                { value: 'active' as const, label: 'Active' },
                { value: 'paused' as const, label: 'Inactive' },
              ].map((st) => (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => setStatus(st.value)}
                  className={`rounded-lg px-4 py-1.5 text-sm font-medium transition-colors min-h-[36px] ${
                    status === st.value
                      ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                      : 'text-[#55655C] dark:text-[#9EB0A6]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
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
            {saving ? 'Saving...' : editingBatch ? 'Save changes' : 'Create batch'}
          </button>
        </div>
      </form>
  );
}
