'use client';

import React from 'react';
import Link from 'next/link';
import { CalendarClock, CheckSquare } from 'lucide-react';
import { useTeacherScope } from '@/components/views/teacher/TeacherHomeView';
import { StatusText } from '@/components/ui/StatusText';
import { EmptyState } from '@/components/ui/EmptyState';
import { formatReadableDate, getTodayISO, getTodayShortWeekday } from '@/lib/validation';

export function TeacherTodayClassesView() {
  const { myBatches, myStudents, myAttendance } = useTeacherScope();
  const today = getTodayISO();
  const todayDay = getTodayShortWeekday();

  const todaysClasses = myBatches.filter((b) => b.scheduleDays.includes(todayDay));
  const todayAtt = myAttendance.filter((a) => a.date === today);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
          Today’s classes
        </h2>
        <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
          {formatReadableDate(today)} ({todayDay})
        </p>
      </div>

      {todaysClasses.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No classes scheduled today"
          description="You do not have any batches listed for today."
        />
      ) : (
        <div className="space-y-4">
          {todaysClasses.map((batch) => {
            const roster = myStudents.filter((s) => s.batchId === batch.id);
            const recs = todayAtt.filter((a) => a.batchId === batch.id);
            const present = recs.filter((r) => r.status === 'present').length;
            const late = recs.filter((r) => r.status === 'late').length;
            const absent = recs.filter((r) => r.status === 'absent').length;
            const isComplete = roster.length > 0 && recs.length >= roster.length;

            return (
              <div
                key={batch.id}
                className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {batch.name}
                    </h3>
                    {isComplete ? (
                      <StatusText status="present" customLabel="Attendance done" />
                    ) : (
                      <StatusText status="unmarked" customLabel="Attendance pending" />
                    )}
                  </div>
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                    {batch.startTime} – {batch.endTime}
                    {batch.room ? ` · ${batch.room}` : ''} · {roster.length} students
                  </p>
                  {recs.length > 0 && (
                    <p className="text-xs tabular-nums text-[#55655C] dark:text-[#9EB0A6]">
                      Present: <strong className="text-[#1E7A4C]">{present}</strong> · Late:{' '}
                      <strong className="text-[#B86E00]">{late}</strong> · Absent:{' '}
                      <strong className="text-[#C4332B]">{absent}</strong>
                    </p>
                  )}
                </div>

                <Link
                  href={`/app/teacher/take-attendance?batchId=${batch.id}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] min-h-[44px] whitespace-nowrap shrink-0"
                >
                  <CheckSquare className="h-4 w-4" />
                  {isComplete ? 'Edit attendance' : 'Take attendance'}
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
