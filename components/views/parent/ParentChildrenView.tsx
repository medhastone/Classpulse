'use client';

import React, { useState } from 'react';
import { CalendarPlus, GraduationCap } from 'lucide-react';
import { useParentScope } from '@/components/views/parent/ParentHomeView';
import { EmptyState } from '@/components/ui/EmptyState';
import { LeaveFormModal } from '@/components/forms/LeaveFormModal';

export function ParentChildrenView() {
  const { myChildren, batches, myAttendance } = useParentScope();
  const [leaveForStudentId, setLeaveForStudentId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
          My children
        </h2>
        <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
          Enrolled batches, class timings, and attendance overview.
        </p>
      </div>

      {myChildren.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No children linked"
          description="Ask the coaching office to link your child’s enrollment to your mobile number."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {myChildren.map((child) => {
            const batch = batches.find((b) => b.id === child.batchId);
            const recs = myAttendance.filter((a) => a.studentId === child.id);
            const attended = recs.filter((r) => r.status === 'present' || r.status === 'late').length;
            const rate = recs.length > 0 ? Math.round((attended / recs.length) * 100) : null;

            return (
              <div
                key={child.id}
                className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {child.fullName}
                    </h3>
                    <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                      Roll {child.rollNumber} · {child.classLevel}
                    </p>
                  </div>
                  {rate !== null && (
                    <div className="text-right">
                      <p className="font-display text-xl font-bold tabular-nums text-[#26734D] dark:text-[#63C794]">
                        {rate}%
                      </p>
                      <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Attendance</p>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5 text-sm text-[#3F4E46] dark:text-[#C0CFC6] border-t border-[#E2E7E4] dark:border-[#25342C] pt-4">
                  <p>
                    <strong className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                      Batch:
                    </strong>{' '}
                    {child.batchName}
                  </p>
                  {batch && (
                    <>
                      <p className="tabular-nums">
                        <strong className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                          Timings:
                        </strong>{' '}
                        {batch.startTime} – {batch.endTime} ({batch.scheduleDays.join(', ')})
                      </p>
                      <p>
                        <strong className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                          Teacher:
                        </strong>{' '}
                        {batch.teacherName}
                      </p>
                    </>
                  )}
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setLeaveForStudentId(child.id)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#26734D] px-4 py-2 text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:bg-[#ECF5F0] dark:hover:bg-[#1A3326] min-h-[40px]"
                  >
                    <CalendarPlus className="h-4 w-4" />
                    Request leave for {child.fullName.split(' ')[0]}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <LeaveFormModal
        open={Boolean(leaveForStudentId)}
        onClose={() => setLeaveForStudentId(null)}
        availableStudents={myChildren}
        defaultStudentId={leaveForStudentId || undefined}
      />
    </div>
  );
}
