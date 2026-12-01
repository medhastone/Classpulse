'use client';

import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-6 py-12 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#ECF5F0] dark:bg-[#1A3326] text-[#26734D] dark:text-[#57B786]">
        <Icon className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[44px] whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
