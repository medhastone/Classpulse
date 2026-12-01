'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Bell,
  BookOpen,
  CheckSquare,
  Phone,
  Plus,
  Users,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { FollowUpFormModal } from '@/components/forms/FollowUpFormModal';
import { NotificationFormModal } from '@/components/forms/NotificationFormModal';
import type { FollowUpTask } from '@/lib/types';
import { formatReadableDate, getTodayISO, getTodayShortWeekday } from '@/lib/validation';

export function OwnerHomeView() {
  const router = useRouter();
  const {
    dataLoading,
    institute,
    students,
    batches,
    attendance,
    notifications,
    followups,
    markNotificationRead,
  } = useApp();

  const [followUpModalOpen, setFollowUpModalOpen] = useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState<FollowUpTask | null>(null);
  const [notifModalOpen, setNotifModalOpen] = useState(false);

  const today = getTodayISO();
  const todayDay = getTodayShortWeekday();

  const metrics = useMemo(() => {
    const activeStudents = students.filter((s) => s.status === 'active');
    const todayAttendance = attendance.filter((a) => a.date === today);

    const presentCount = todayAttendance.filter((a) => a.status === 'present').length;
    const absentCount = todayAttendance.filter((a) => a.status === 'absent').length;
    const lateCount = todayAttendance.filter((a) => a.status === 'late').length;

    const markedStudentIds = new Set(todayAttendance.map((a) => a.studentId));
    const todaysBatches = batches.filter(
      (b) => b.status === 'active' && b.scheduleDays.includes(todayDay)
    );
    const todaysBatchIds = new Set(todaysBatches.map((b) => b.id));
    const studentsScheduledToday = activeStudents.filter((s) => todaysBatchIds.has(s.batchId));
    const unmarkedCount = studentsScheduledToday.filter((s) => !markedStudentIds.has(s.id)).length;

    const pendingReplies = notifications.filter((n) => n.needsReply && !n.replyText);
    const activeFollowUps = followups.filter((f) => f.status !== 'resolved');

    return {
      totalStudents: activeStudents.length,
      presentCount,
      absentCount,
      lateCount,
      unmarkedCount,
      todaysBatches,
      todayAttendance,
      pendingReplies,
      activeFollowUps,
    };
  }, [students, batches, attendance, notifications, followups, today, todayDay]);

  if (dataLoading) return <LoadingSkeleton rows={5} />;

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#55655C] dark:text-[#9EB0A6]">
            {formatReadableDate(today)} · {institute?.name}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Today at a glance
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/app/owner/attendance"
            className="inline-flex items-center gap-2 rounded-xl bg-[#26734D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <CheckSquare className="h-4 w-4" />
            Mark attendance
          </Link>
          <button
            type="button"
            onClick={() => setNotifModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-4 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#F0F4F1] dark:hover:bg-[#1E2B24] transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Bell className="h-4 w-4" />
            Message parents
          </button>
        </div>
      </div>

      {/* 5 Core Attendance Summary Numbers */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <Link
          href="/app/owner/students"
          className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">Total students</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#202B25] dark:text-[#EDF3EF]">
            {metrics.totalStudents}
          </p>
        </Link>

        <Link
          href="/app/owner/attendance"
          className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">Present today</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#1E7A4C] dark:text-[#4BC485]">
            {metrics.presentCount}
          </p>
        </Link>

        <Link
          href="/app/owner/attendance"
          className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">Absent today</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#C4332B] dark:text-[#F0726B]">
            {metrics.absentCount}
          </p>
        </Link>

        <Link
          href="/app/owner/attendance"
          className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">Late students</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#B86E00] dark:text-[#F0B44C]">
            {metrics.lateCount}
          </p>
        </Link>

        <Link
          href="/app/owner/attendance"
          className="col-span-2 sm:col-span-1 rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
            Attendance not marked
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#202B25] dark:text-[#EDF3EF]">
            {metrics.unmarkedCount}
          </p>
        </Link>
      </div>

      {/* Today's Classes */}
      <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C]">
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E7E4] dark:border-[#25342C] px-5 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              Today’s classes
            </h3>
            <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
              {metrics.todaysBatches.length} active batches scheduled for {todayDay}
            </p>
          </div>
          <Link
            href="/app/owner/batches"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:underline whitespace-nowrap"
          >
            All batches
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {metrics.todaysBatches.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={BookOpen}
              title="No classes scheduled today"
              description="Create your coaching batches and select their weekly days to track daily attendance."
              actionLabel="Manage batches"
              onAction={() => {
                router.push('/app/owner/batches');
              }}
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
            {metrics.todaysBatches.map((batch) => {
              const batchStudents = students.filter(
                (s) => s.batchId === batch.id && s.status === 'active'
              );
              const marked = metrics.todayAttendance.filter((a) => a.batchId === batch.id);
              const isCompleted = batchStudents.length > 0 && marked.length >= batchStudents.length;

              return (
                <div
                  key={batch.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 hover:bg-[#FAFBF9] dark:hover:bg-[#1B2721] transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {batch.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#55655C] dark:text-[#9EB0A6]">
                      <span className="tabular-nums">
                        {batch.startTime} – {batch.endTime}
                      </span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{batch.teacherName}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span className="tabular-nums">{batchStudents.length} students</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    {isCompleted ? (
                      <StatusText
                        status="present"
                        customLabel={`Marked (${marked.length}/${batchStudents.length})`}
                      />
                    ) : (
                      <StatusText
                        status="unmarked"
                        customLabel={`Not marked (${marked.length}/${batchStudents.length})`}
                      />
                    )}
                    <Link
                      href={`/app/owner/attendance?batchId=${batch.id}`}
                      className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] hover:text-[#26734D] transition-colors whitespace-nowrap min-h-[38px] inline-flex items-center"
                    >
                      {isCompleted ? 'Review' : 'Take attendance'}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Bottom 2-Column Split: Pending Parent Replies & Staff Follow-up Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Parent Replies */}
        <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] flex flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-[#E2E7E4] dark:border-[#25342C] px-5 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                Pending parent replies
              </h3>
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                {metrics.pendingReplies.length} waiting for confirmation
              </p>
            </div>
            <Link
              href="/app/owner/notifications"
              className="text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:underline whitespace-nowrap"
            >
              View all
            </Link>
          </div>

          {metrics.pendingReplies.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#55655C] dark:text-[#9EB0A6]">
              All parent updates have been acknowledged.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
              {metrics.pendingReplies.slice(0, 4).map((item) => (
                <div key={item.id} className="px-5 py-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {item.recipientName}
                      {item.studentName && (
                        <span className="font-normal text-[#55655C] dark:text-[#9EB0A6]">
                          {' '}
                          · {item.studentName}
                        </span>
                      )}
                    </p>
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      className="text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline shrink-0"
                    >
                      Mark seen
                    </button>
                  </div>
                  <p className="text-xs font-medium text-[#202B25] dark:text-[#EDF3EF]">
                    {item.title}
                  </p>
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
                    {item.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Staff Follow-up Tasks */}
        <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] flex flex-col">
          <div className="flex items-center justify-between gap-4 border-b border-[#E2E7E4] dark:border-[#25342C] px-5 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                Staff follow-up tasks
              </h3>
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                {metrics.activeFollowUps.length} open parent calls
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingFollowUp(null);
                setFollowUpModalOpen(true);
              }}
              className="inline-flex items-center gap-1 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:underline whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              Add task
            </button>
          </div>

          {metrics.activeFollowUps.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#55655C] dark:text-[#9EB0A6]">
              <Users className="mx-auto h-6 w-6 text-[#26734D] mb-2" />
              No pending staff follow-ups right now.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
              {metrics.activeFollowUps.slice(0, 4).map((task) => (
                <div key={task.id} className="px-5 py-4 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                        {task.studentName}{' '}
                        <span className="font-normal text-[#55655C] dark:text-[#9EB0A6]">
                          · {task.batchName}
                        </span>
                      </p>
                      <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        Parent: {task.parentName} · Assigned to {task.teacherName}
                      </p>
                    </div>
                    <StatusText status={task.status} />
                  </div>
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
                    {task.reason}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <a
                      href={`tel:${task.parentPhone.replace(/\s+/g, '')}`}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5" />
                      {task.parentPhone}
                    </a>
                    <span className="text-[#D0D8D3] dark:text-[#35483E]" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFollowUp(task);
                        setFollowUpModalOpen(true);
                      }}
                      className="text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:text-[#26734D] underline"
                    >
                      Update status
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <FollowUpFormModal
        open={followUpModalOpen}
        onClose={() => {
          setFollowUpModalOpen(false);
          setEditingFollowUp(null);
        }}
        editingTask={editingFollowUp}
      />

      <NotificationFormModal
        open={notifModalOpen}
        onClose={() => setNotifModalOpen(false)}
      />
    </div>
  );
}
