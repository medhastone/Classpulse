'use client';

import React, { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { TeacherHomeView } from '@/components/views/teacher/TeacherHomeView';
import { TeacherBatchesView } from '@/components/views/teacher/TeacherBatchesView';
import { TeacherTakeAttendanceView } from '@/components/views/teacher/TeacherTakeAttendanceView';
import { TeacherTodayClassesView } from '@/components/views/teacher/TeacherTodayClassesView';
import { TeacherHistoryView } from '@/components/views/teacher/TeacherHistoryView';
import { TeacherLeavesView } from '@/components/views/teacher/TeacherLeavesView';
import { TeacherFollowUpsView } from '@/components/views/teacher/TeacherFollowUpsView';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

const SECTION_TITLES: Record<string, string> = {
  home: 'Home',
  batches: 'My batches',
  'take-attendance': 'Take attendance',
  today: "Today's classes",
  history: 'Attendance history',
  leaves: 'Leave requests',
  followups: 'Parent follow-ups',
};

export default function TeacherAreaPage() {
  const params = useParams<{ section?: string[] }>();
  const slug = params?.section?.[0] || 'home';
  const title = SECTION_TITLES[slug] || 'Home';

  const renderSection = () => {
    switch (slug) {
      case 'batches':
        return <TeacherBatchesView />;
      case 'take-attendance':
        return (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <TeacherTakeAttendanceView />
          </Suspense>
        );
      case 'today':
        return <TeacherTodayClassesView />;
      case 'history':
        return <TeacherHistoryView />;
      case 'leaves':
        return <TeacherLeavesView />;
      case 'followups':
        return <TeacherFollowUpsView />;
      default:
        return <TeacherHomeView />;
    }
  };

  return (
    <AppShell role="teacher" title={title}>
      {renderSection()}
    </AppShell>
  );
}
