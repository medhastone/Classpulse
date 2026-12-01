'use client';

import React from 'react';
import { Search, X } from 'lucide-react';

interface FilterOption {
  value: string;
  label: string;
}

interface SearchFilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder: string;
  filters?: FilterOption[];
  activeFilter?: string;
  onFilterChange?: (val: string) => void;
  rightSlot?: React.ReactNode;
}

export function SearchFilterBar({
  search,
  onSearchChange,
  searchPlaceholder,
  filters,
  activeFilter,
  onFilterChange,
  rightSlot,
}: SearchFilterBarProps) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="relative flex-1 max-w-md">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#55655C] dark:text-[#9EB0A6]" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={searchPlaceholder}
          className="w-full rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] pl-10 pr-9 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] placeholder:text-[#74857B] dark:placeholder:text-[#7D9186] focus:border-[#26734D] focus:outline-none focus:ring-2 focus:ring-[#26734D]/20 min-h-[44px]"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            aria-label="Clear search"
            className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-[#55655C] hover:bg-[#F0F4F1] dark:hover:bg-[#25342C]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {filters && filters.length > 0 && onFilterChange && (
          <div className="inline-flex items-center gap-1 rounded-xl bg-[#ECEFE9] dark:bg-[#1A2620] p-1 overflow-x-auto max-w-full">
            {filters.map((f) => {
              const isActive = activeFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => onFilterChange(f.value)}
                  className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                    isActive
                      ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                      : 'text-[#55655C] dark:text-[#9EB0A6] hover:text-[#202B25] dark:hover:text-[#EDF3EF]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        )}
        {rightSlot}
      </div>
    </div>
  );
}
