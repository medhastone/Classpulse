'use client';

import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '@/hooks/use-pwa-install';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 z-50 flex items-center gap-2.5 rounded-xl bg-[#202B25] dark:bg-[#EDF3EF] px-4 py-2.5 text-sm font-medium text-white dark:text-[#101714] shadow-lg"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>You are offline. Changes will sync when internet returns.</span>
    </div>
  );
}
