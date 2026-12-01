'use client';

import React from 'react';
import Link from 'next/link';

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-30 bg-[#F7F8F6]/95 dark:bg-[#101714]/95 backdrop-blur-sm border-b border-[#E2E7E4] dark:border-[#25342C]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-tight text-[#202B25] dark:text-[#EDF3EF] whitespace-nowrap shrink-0"
        >
          ClassPulse
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#55655C] dark:text-[#9EB0A6]">
          <Link
            href="/#how-it-works"
            className="hover:text-[#202B25] dark:hover:text-[#EDF3EF] transition-colors whitespace-nowrap shrink-0"
          >
            How it works
          </Link>
          <Link
            href="/#for-owners"
            className="hover:text-[#202B25] dark:hover:text-[#EDF3EF] transition-colors whitespace-nowrap shrink-0"
          >
            For owners
          </Link>
          <Link
            href="/#for-teachers"
            className="hover:text-[#202B25] dark:hover:text-[#EDF3EF] transition-colors whitespace-nowrap shrink-0"
          >
            For teachers
          </Link>
          <Link
            href="/#for-parents"
            className="hover:text-[#202B25] dark:hover:text-[#EDF3EF] transition-colors whitespace-nowrap shrink-0"
          >
            For parents
          </Link>
        </nav>

        <div className="flex items-center shrink-0">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center rounded-xl bg-[#26734D] px-4 py-2 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            Start free
          </Link>
        </div>
      </div>
    </header>
  );
}
