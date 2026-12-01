'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BookOpen, CheckSquare, ChevronDown, ChevronUp, Phone } from 'lucide-react';
import { useTeacherScope } from '@/components/views/teacher/TeacherHomeView';
import { EmptyState } from '@/components/ui/EmptyState';

export function TeacherBatchesView() {
  const { myBatches, myStudents } = useTeacherScope();
  const [expandedBatchId, setExpandedBatchId] = useState<string | null>(myBatches[0]?.id || null);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
          My batches
        </h2>
        <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
          Review your assigned batches, class schedules, and student lists.
        </p>
      </div>

      {myBatches.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No batches assigned yet"
          description="Ask your coaching institute owner to assign you to a class or batch."
        />
      ) : (
        <div className="space-y-4">
          {myBatches.map((batch) => {
            const roster = myStudents.filter((s) => s.batchId === batch.id);
            const isExpanded = expandedBatchId === batch.id;

            return (
              <div
                key={batch.id}
                className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] overflow-hidden"
              >
                <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                      {batch.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                      {batch.subject} · {batch.startTime} – {batch.endTime} ·{' '}
                      {batch.scheduleDays.join(', ')}
                      {batch.room ? ` · ${batch.room}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setExpandedBatchId(isExpanded ? null : batch.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] min-h-[38px]"
                    >
                      <span className="tabular-nums">{roster.length} students</span>
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>

                    <Link
                      href={`/app/teacher/take-attendance?batchId=${batch.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#26734D] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E5C3D] min-h-[38px] whitespace-nowrap"
                    >
                      <CheckSquare className="h-3.5 w-3.5" />
                      Take attendance
                    </Link>
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-[#E2E7E4] dark:border-[#25342C] bg-[#FAFBF9] dark:bg-[#131C18] divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
                    {roster.length === 0 ? (
                      <p className="px-5 py-4 text-sm text-[#55655C] dark:text-[#9EB0A6]">
                        No active students enrolled in this batch yet.
                      </p>
                    ) : (
                      roster.map((stu) => (
                        <div
                          key={stu.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-5 py-3.5 text-sm"
                        >
                          <div>
                            <p className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                              {stu.fullName}{' '}
                              <span className="text-xs font-normal text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                                ({stu.rollNumber})
                              </span>
                            </p>
                            <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                              Parent: {stu.parentName}
                            </p>
                          </div>
                          <a
                            href={`tel:${stu.parentPhone.replace(/\s+/g, '')}`}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline tabular-nums"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {stu.parentPhone}
                          </a>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
