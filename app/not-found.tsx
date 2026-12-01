import React from 'react';
import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F7F8F6] dark:bg-[#101714] text-[#202B25] dark:text-[#EDF3EF] px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#26734D] dark:text-[#63C794]">
        ClassPulse
      </p>
      <h1 className="mt-2 text-2xl sm:text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-[#55655C] dark:text-[#9EB0A6] max-w-md">
        The page you are looking for does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center justify-center rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E5C3D] transition-colors"
      >
        Back to Home
      </Link>
    </div>
  );
}
