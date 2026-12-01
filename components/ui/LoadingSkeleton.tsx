'use client';

import React from 'react';

export function LoadingSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading content">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-24 rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5"
          >
            <div className="h-3.5 w-24 rounded bg-[#E6ECE8] dark:bg-[#23322A] animate-pulse" />
            <div className="mt-3 h-7 w-14 rounded bg-[#E6ECE8] dark:bg-[#23322A] animate-pulse" />
          </div>
        ))}
      </div>
      <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center justify-between px-5 py-4">
            <div className="space-y-2">
              <div className="h-4 w-44 rounded bg-[#E6ECE8] dark:bg-[#23322A] animate-pulse" />
              <div className="h-3 w-28 rounded bg-[#EEF2EF] dark:bg-[#1E2B24] animate-pulse" />
            </div>
            <div className="h-4 w-20 rounded bg-[#EEF2EF] dark:bg-[#1E2B24] animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
