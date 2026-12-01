'use client';

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/layout/AppShell';
import { ParentHomeView } from '@/components/views/parent/ParentHomeView';
import { ParentChildrenView } from '@/components/views/parent/ParentChildrenView';
import { ParentTodayView } from '@/components/views/parent/ParentTodayView';
import { ParentHistoryView } from '@/components/views/parent/ParentHistoryView';
import { ParentLeavesView } from '@/components/views/parent/ParentLeavesView';
import { ParentNotificationsView } from '@/components/views/parent/ParentNotificationsView';
import { ParentProfileView } from '@/components/views/parent/ParentProfileView';

const SECTION_TITLES: Record<string, string> = {
  home: 'Home',
  children: 'My children',
  today: "Today's attendance",
  history: 'Attendance history',
  leaves: 'Leave requests',
  notifications: 'Notifications',
  profile: 'Profile',
};

export default function ParentAreaPage() {
  const params = useParams<{ section?: string[] }>();
  const slug = params?.section?.[0] || 'home';
  const title = SECTION_TITLES[slug] || 'Home';

  const renderSection = () => {
    switch (slug) {
      case 'children':
        return <ParentChildrenView />;
      case 'today':
        return <ParentTodayView />;
      case 'history':
        return <ParentHistoryView />;
      case 'leaves':
        return <ParentLeavesView />;
      case 'notifications':
        return <ParentNotificationsView />;
      case 'profile':
        return <ParentProfileView />;
      default:
        return <ParentHomeView />;
    }
  };

  return (
    <AppShell role="parent" title={title}>
      {renderSection()}
    </AppShell>
  );
}
