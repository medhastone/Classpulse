'use client';

import React, { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { OwnerHomeView } from '@/components/views/owner/OwnerHomeView';
import { OwnerStudentsView } from '@/components/views/owner/OwnerStudentsView';
import { OwnerParentsView } from '@/components/views/owner/OwnerParentsView';
import { OwnerTeachersView } from '@/components/views/owner/OwnerTeachersView';
import { OwnerBatchesView } from '@/components/views/owner/OwnerBatchesView';
import { OwnerAttendanceView } from '@/components/views/owner/OwnerAttendanceView';
import { OwnerReportsView } from '@/components/views/owner/OwnerReportsView';
import { OwnerNotificationsView } from '@/components/views/owner/OwnerNotificationsView';
import { OwnerSettingsView } from '@/components/views/owner/OwnerSettingsView';
import { LoadingSkeleton } from '@/components/ui/LoadingSkeleton';

const SECTION_TITLES: Record<string, string> = {
  home: 'Home',
  students: 'Students',
  parents: 'Parents',
  teachers: 'Teachers',
  batches: 'Classes and batches',
  attendance: 'Attendance',
  reports: 'Reports',
  notifications: 'Notifications',
  settings: 'Settings',
};

export default function OwnerAreaPage() {
  const params = useParams<{ section?: string[] }>();
  const slug = params?.section?.[0] || 'home';
  const title = SECTION_TITLES[slug] || 'Home';

  const renderSection = () => {
    switch (slug) {
      case 'students':
        return <OwnerStudentsView />;
      case 'parents':
        return <OwnerParentsView />;
      case 'teachers':
        return <OwnerTeachersView />;
      case 'batches':
        return <OwnerBatchesView />;
      case 'attendance':
        return (
          <Suspense fallback={<LoadingSkeleton rows={5} />}>
            <OwnerAttendanceView />
          </Suspense>
        );
      case 'reports':
        return <OwnerReportsView />;
      case 'notifications':
        return <OwnerNotificationsView />;
      case 'settings':
        return <OwnerSettingsView />;
      default:
        return <OwnerHomeView />;
    }
  };

  return (
    <AppShell role="owner" title={title}>
      {renderSection()}
    </AppShell>
  );
}
