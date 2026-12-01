'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, CheckSquare, Phone, ShieldAlert } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';
import { FollowUpFormModal } from '@/components/forms/FollowUpFormModal';
import type { FollowUpTask } from '@/lib/types';
import { formatReadableDate, getTodayISO, getTodayShortWeekday } from '@/lib/validation';

export function useTeacherScope() {
  const { teachers, activeTeacherId, batches, students, followups, leaves, attendance } = useApp();
  const currentTeacher = teachers.find((t) => t.id === activeTeacherId) || teachers[0] || null;

  // Strict role isolation: teachers can ONLY see batches explicitly assigned to them
  const myBatches = useMemo(() => {
    if (!currentTeacher || currentTeacher.status === 'inactive') return [];
    return batches.filter((b) => b.teacherId === currentTeacher.id && b.status === 'active');
  }, [batches, currentTeacher]);

  const myBatchIds = useMemo(() => new Set(myBatches.map((b) => b.id)), [myBatches]);

  const myStudents = useMemo(
    () => students.filter((s) => myBatchIds.has(s.batchId) && s.status === 'active'),
    [students, myBatchIds]
  );

  const myAttendance = useMemo(
    () => attendance.filter((a) => myBatchIds.has(a.batchId)),
    [attendance, myBatchIds]
  );

  const myLeaves = useMemo(
    () => leaves.filter((l) => myBatchIds.has(l.batchId)),
    [leaves, myBatchIds]
  );

  const myFollowUps = useMemo(() => {
    if (!currentTeacher || currentTeacher.status === 'inactive') return [];
    return followups.filter(
      (f) => f.teacherId === currentTeacher.id || myBatches.some((b) => b.name === f.batchName)
    );
  }, [followups, currentTeacher, myBatches]);

  return {
    currentTeacher,
    myBatches,
    myStudents,
    myAttendance,
    myLeaves,
    myFollowUps,
  };
}

export function TeacherHomeView() {
  const { dataLoading } = useApp();
  const { currentTeacher, myBatches, myStudents, myAttendance, myFollowUps } = useTeacherScope();
  const [editingFollowUp, setEditingFollowUp] = useState<FollowUpTask | null>(null);

  const today = getTodayISO();
  const todayDay = getTodayShortWeekday();

  const summary = useMemo(() => {
    const todaysClasses = myBatches.filter((b) => b.scheduleDays.includes(todayDay));
    const todayAtt = myAttendance.filter((a) => a.date === today);

    const pendingBatches = todaysClasses.filter((batch) => {
      const bStudents = myStudents.filter((s) => s.batchId === batch.id);
      const bMarked = todayAtt.filter((a) => a.batchId === batch.id);
      return bStudents.length > 0 && bMarked.length < bStudents.length;
    });

    const pendingFollowUps = myFollowUps.filter((f) => f.status !== 'resolved');

    return {
      todaysClasses,
      todayAtt,
      pendingBatches,
      pendingFollowUps,
    };
  }, [myBatches, myStudents, myAttendance, myFollowUps, today, todayDay]);

  if (dataLoading) return <LoadingSkeleton rows={4} />;

  if (currentTeacher?.status === 'inactive') {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Teacher account is inactive"
        description="Your teacher profile is currently marked inactive. Please contact your coaching owner to activate your batch access."
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm text-[#55655C] dark:text-[#9EB0A6]">
            {formatReadableDate(today)} · {currentTeacher?.fullName || 'Teacher'} · Assigned batches only ({myBatches.length})
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Good day, {currentTeacher?.fullName.split(' ')[0] || 'Teacher'}
          </h2>
        </div>

        <Link
          href="/app/teacher/take-attendance"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[44px] whitespace-nowrap"
        >
          <CheckSquare className="h-4 w-4" />
          Take attendance
        </Link>
      </div>

      {/* 4 Key Teacher KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/app/teacher/today"
          className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">Today’s classes</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">
            {summary.todaysClasses.length}
          </p>
        </Link>

        <Link
          href="/app/teacher/batches"
          className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">My students</p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums">{myStudents.length}</p>
        </Link>

        <Link
          href="/app/teacher/take-attendance"
          className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
            Attendance not done
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#B86E00] dark:text-[#F0B44C]">
            {summary.pendingBatches.length}
          </p>
        </Link>

        <Link
          href="/app/teacher/followups"
          className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 hover:border-[#26734D] transition-colors"
        >
          <p className="text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
            Pending follow-ups
          </p>
          <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#C4332B] dark:text-[#F0726B]">
            {summary.pendingFollowUps.length}
          </p>
        </Link>
      </div>

      {/* Today's Classes with Student Counts & Completion Status */}
      <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C]">
        <div className="flex items-center justify-between border-b border-[#E2E7E4] dark:border-[#25342C] px-5 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              Today’s assigned classes &amp; batch strength
            </h3>
            <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
              Tap any class to mark or submit an attendance correction.
            </p>
          </div>
          <Link
            href="/app/teacher/batches"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:underline whitespace-nowrap"
          >
            My batches ({myBatches.length})
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {summary.todaysClasses.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={BookOpen}
              title={
                myBatches.length === 0
                  ? 'No batches assigned to your account'
                  : 'No assigned classes scheduled for today'
              }
              description={
                myBatches.length === 0
                  ? 'Ask your coaching owner to assign your batches in the Teachers section.'
                  : 'Check My batches to see your full weekly coaching timetable.'
              }
            />
          </div>
        ) : (
          <div className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
            {summary.todaysClasses.map((batch) => {
              const batchStudents = myStudents.filter((s) => s.batchId === batch.id);
              const marked = summary.todayAtt.filter((a) => a.batchId === batch.id);
              const isDone = batchStudents.length > 0 && marked.length >= batchStudents.length;

              return (
                <div
                  key={batch.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {batch.name}
                    </p>
                    <p className="mt-0.5 text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                      {batch.startTime} – {batch.endTime}
                      {batch.room ? ` · ${batch.room}` : ''} · {batchStudents.length} students
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    {isDone ? (
                      <StatusText status="present" customLabel="Completed" />
                    ) : (
                      <StatusText
                        status="unmarked"
                        customLabel={`Pending (${marked.length}/${batchStudents.length})`}
                      />
                    )}
                    <Link
                      href={`/app/teacher/take-attendance?batchId=${batch.id}`}
                      className={`rounded-xl px-4 py-2 text-xs font-medium min-h-[38px] inline-flex items-center whitespace-nowrap transition-colors ${
                        isDone
                          ? 'border border-[#E2E7E4] dark:border-[#25342C] text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D]'
                          : 'bg-[#26734D] text-white hover:bg-[#1E5C3D]'
                      }`}
                    >
                      {isDone ? 'Submit correction' : 'Mark now'}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pending Follow-ups */}
      <section className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C]">
        <div className="flex items-center justify-between border-b border-[#E2E7E4] dark:border-[#25342C] px-5 py-4">
          <div>
            <h3 className="font-display text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              Pending parent follow-ups
            </h3>
            <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
              Parents to call regarding recent absences or late arrivals in your assigned batches.
            </p>
          </div>
          <Link
            href="/app/teacher/followups"
            className="text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:underline whitespace-nowrap"
          >
            All follow-ups
          </Link>
        </div>

        {summary.pendingFollowUps.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#55655C] dark:text-[#9EB0A6]">
            No pending follow-up calls right now.
          </div>
        ) : (
          <div className="divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
            {summary.pendingFollowUps.slice(0, 4).map((task) => (
              <div
                key={task.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4"
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                    {task.studentName}{' '}
                    <span className="font-normal text-[#55655C] dark:text-[#9EB0A6]">
                      · {task.batchName}
                    </span>
                  </p>
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">{task.reason}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <a
                    href={`tel:${task.parentPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs font-medium text-[#26734D] dark:text-[#63C794] min-h-[38px]"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    Call {task.parentName.split(' ')[0]}
                  </a>
                  <button
                    type="button"
                    onClick={() => setEditingFollowUp(task)}
                    className="rounded-xl bg-[#F0F4F1] dark:bg-[#24342B] px-3 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] min-h-[38px]"
                  >
                    Log response
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <FollowUpFormModal
        open={Boolean(editingFollowUp)}
        onClose={() => setEditingFollowUp(null)}
        editingTask={editingFollowUp}
      />
    </div>
  );
}
