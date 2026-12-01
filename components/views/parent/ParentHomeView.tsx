'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarPlus, Clock, GraduationCap, MessageSquareReply } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { LeaveFormModal } from '@/components/forms/LeaveFormModal';
import { formatReadableDate, getTodayISO, normalizePhoneDigits } from '@/lib/validation';

export function useParentScope() {
  const { parents, activeParentId, students, batches, attendance, leaves, notifications } = useApp();

  const currentParent = parents.find((p) => p.id === activeParentId) || parents[0] || null;

  // Strict family isolation: parents can ONLY see children explicitly linked to their account
  const myChildren = useMemo(() => {
    if (!currentParent) return [];
    const parentDigits = normalizePhoneDigits(currentParent.phone).slice(-10);
    return students.filter((s) => {
      if (s.parentId && s.parentId === currentParent.id) return true;
      if (
        !s.parentId &&
        parentDigits.length === 10 &&
        normalizePhoneDigits(s.parentPhone).slice(-10) === parentDigits
      ) {
        return true;
      }
      return false;
    });
  }, [students, currentParent]);

  const myChildIds = useMemo(() => new Set(myChildren.map((c) => c.id)), [myChildren]);

  const myAttendance = useMemo(
    () =>
      attendance
        .filter((a) => myChildIds.has(a.studentId))
        .sort((a, b) => (a.date < b.date ? 1 : -1)),
    [attendance, myChildIds]
  );

  const myLeaves = useMemo(
    () => leaves.filter((l) => myChildIds.has(l.studentId)),
    [leaves, myChildIds]
  );

  const myNotifications = useMemo(() => {
    if (!currentParent) return [];
    return notifications.filter(
      (n) =>
        n.parentId === currentParent.id ||
        (n.recipientRole === 'parent' && n.parentId === '') ||
        myChildren.some((c) => c.fullName === n.studentName && n.parentId === currentParent.id)
    );
  }, [notifications, currentParent, myChildren]);

  return {
    currentParent,
    myChildren,
    batches,
    myAttendance,
    myLeaves,
    myNotifications,
  };
}

export function ParentHomeView() {
  const { dataLoading, institute, replyToAttendance } = useApp();
  const { currentParent, myChildren, batches, myAttendance } = useParentScope();

  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [quickReplyOpen, setQuickReplyOpen] = useState(false);
  const [quickReplyText, setQuickReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  const today = getTodayISO();

  const activeChild =
    myChildren.find((c) => c.id === selectedChildId) || myChildren[0] || null;

  const childBatch = activeChild
    ? batches.find((b) => b.id === activeChild.batchId) || null
    : null;

  const todayRecord = activeChild
    ? myAttendance.find((a) => a.studentId === activeChild.id && a.date === today) || null
    : null;

  const recentHistory = activeChild
    ? myAttendance.filter((a) => a.studentId === activeChild.id).slice(0, 6)
    : [];

  if (dataLoading) return <LoadingSkeleton rows={4} />;

  if (!activeChild) {
    return (
      <EmptyState
        icon={GraduationCap}
        title="No child linked to your account"
        description="For privacy and security, parents can only view children linked to their registered mobile number. Please ask your coaching institute to link your child’s profile."
      />
    );
  }

  const handleQuickReply = async (textToUse?: string) => {
    if (!todayRecord) return;
    const text = (textToUse ?? quickReplyText).trim();
    if (!text) return;
    setSendingReply(true);
    const ok = await replyToAttendance(todayRecord.id, text);
    setSendingReply(false);
    if (ok) {
      setQuickReplyText('');
      setQuickReplyOpen(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Greeting + Primary Leave Request Button */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#55655C] dark:text-[#9EB0A6]">
            {formatReadableDate(today)} · {institute?.name} · Linked children ({myChildren.length})
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Hello, {currentParent?.fullName.split(' ')[0] || 'Parent'}
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setLeaveModalOpen(true)}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[46px] whitespace-nowrap"
        >
          <CalendarPlus className="h-4 w-4" />
          Request leave
        </button>
      </div>

      {/* Child Selector (when parent has multiple children) */}
      {myChildren.length > 1 && (
        <div className="inline-flex items-center gap-1 rounded-xl bg-[#ECEFE9] dark:bg-[#1A2620] p-1">
          {myChildren.map((child) => (
            <button
              key={child.id}
              type="button"
              onClick={() => setSelectedChildId(child.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors min-h-[38px] whitespace-nowrap ${
                activeChild.id === child.id
                  ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                  : 'text-[#55655C] dark:text-[#9EB0A6]'
              }`}
            >
              {child.fullName}
            </button>
          ))}
        </div>
      )}

      {/* Main Focal Card: Child's Today Status */}
      <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
              Today’s attendance status
            </p>
            <h3 className="mt-1 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
              {activeChild.fullName}
            </h3>
            <p className="mt-1 text-sm text-[#55655C] dark:text-[#9EB0A6]">
              {activeChild.batchName}
              {childBatch ? ` · ${childBatch.startTime} – ${childBatch.endTime}` : ''}
              {childBatch?.teacherName ? ` · Teacher: ${childBatch.teacherName}` : ''}
            </p>
          </div>

          <div className="sm:text-right">
            {todayRecord ? (
              <div className="space-y-1">
                <div className="text-base">
                  <StatusText status={todayRecord.status} />
                </div>
                {todayRecord.arrivalTime && (
                  <p className="inline-flex items-center gap-1.5 text-sm text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                    <Clock className="h-4 w-4 text-[#26734D]" />
                    Recorded at {todayRecord.arrivalTime}
                  </p>
                )}
              </div>
            ) : (
              <StatusText status="unmarked" customLabel="Attendance not marked yet" />
            )}
          </div>
        </div>

        {todayRecord?.note && (
          <div className="mt-4 pt-4 border-t border-[#E2E7E4] dark:border-[#25342C] text-sm text-[#3F4E46] dark:text-[#C0CFC6]">
            <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">Teacher note:</span>{' '}
            {todayRecord.note}
          </div>
        )}

        {todayRecord?.parentReply && (
          <div className="mt-3 rounded-xl bg-[#ECF5F0] dark:bg-[#162C21] px-3.5 py-2.5 text-xs text-[#1E5C3D] dark:text-[#63C794]">
            <span className="font-semibold">Your quick reply:</span> {todayRecord.parentReply}
          </div>
        )}

        {todayRecord && (
          <div className="mt-4 pt-4 border-t border-[#E2E7E4] dark:border-[#25342C] space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6] inline-flex items-center gap-1">
                <MessageSquareReply className="h-3.5 w-3.5" />
                Send quick reply to teacher:
              </span>
              {[
                'Noted, thank you.',
                'Unwell today, will attend tomorrow.',
                'Running 10 minutes late.',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={sendingReply}
                  onClick={() => handleQuickReply(preset)}
                  className="rounded-lg border border-[#E2E7E4] dark:border-[#25342C] bg-[#FAFBF9] dark:bg-[#101714] px-2.5 py-1 text-xs text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] transition-colors"
                >
                  {preset}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setQuickReplyOpen((v) => !v)}
                className="text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
              >
                {quickReplyOpen ? 'Hide custom reply' : 'Write custom reply'}
              </button>
            </div>

            {quickReplyOpen && (
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={quickReplyText}
                  onChange={(e) => setQuickReplyText(e.target.value)}
                  placeholder="Write a short message for the class teacher..."
                  className="flex-1 rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2 text-xs text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[38px]"
                />
                <button
                  type="button"
                  disabled={sendingReply || !quickReplyText.trim()}
                  onClick={() => handleQuickReply()}
                  className="rounded-xl bg-[#26734D] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-50 min-h-[38px]"
                >
                  {sendingReply ? 'Sending...' : 'Send reply'}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="mt-5 pt-4 border-t border-[#E2E7E4] dark:border-[#25342C] flex flex-wrap items-center gap-4 text-sm">
          <Link
            href="/app/parent/today"
            className="font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
          >
            View today’s details
          </Link>
          <span className="text-[#D0D8D3] dark:text-[#35483E]" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            onClick={() => setLeaveModalOpen(true)}
            className="font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
          >
            Inform about upcoming leave
          </button>
        </div>
      </section>

      {/* Recent Attendance History */}
      <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C]">
        <div className="flex items-center justify-between border-b border-[#E2E7E4] dark:border-[#25342C] px-5 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              Recent attendance history
            </h3>
            <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
              Latest classes recorded for {activeChild.fullName}
            </p>
          </div>
          <Link
            href="/app/parent/history"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:underline whitespace-nowrap"
          >
            Full history
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {recentHistory.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#55655C] dark:text-[#9EB0A6]">
            No attendance records yet for {activeChild.fullName}.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
            {recentHistory.map((rec) => (
              <div
                key={rec.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
              >
                <div>
                  <p className="text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] tabular-nums">
                    {formatReadableDate(rec.date)}
                  </p>
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                    {rec.batchName}
                    {rec.arrivalTime ? ` · ${rec.arrivalTime}` : ''}
                  </p>
                </div>
                <StatusText status={rec.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      <LeaveFormModal
        open={leaveModalOpen}
        onClose={() => setLeaveModalOpen(false)}
        availableStudents={myChildren}
        defaultStudentId={activeChild.id}
      />
    </div>
  );
}
