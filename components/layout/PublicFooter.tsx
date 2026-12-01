import React from 'react';
import Link from 'next/link';

export function PublicFooter() {
  return (
    <footer className="border-t border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-8">
          <div className="max-w-sm">
            <Link
              href="/"
              className="font-display text-lg font-bold tracking-tight text-[#202B25] dark:text-[#EDF3EF]"
            >
              ClassPulse
            </Link>
            <p className="mt-2 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Every Class. Every Student. Every Parent Informed. Simple attendance and parent
              updates built for Indian coaching institutes.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 text-sm">
            <div>
              <p className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">Product</p>
              <ul className="mt-3 space-y-2.5 text-[#55655C] dark:text-[#9EB0A6]">
                <li>
                  <Link href="/#how-it-works" className="hover:text-[#26734D] transition-colors">
                    How it works
                  </Link>
                </li>
                <li>
                  <Link href="/#for-owners" className="hover:text-[#26734D] transition-colors">
                    For coaching owners
                  </Link>
                </li>
                <li>
                  <Link href="/#for-teachers" className="hover:text-[#26734D] transition-colors">
                    For teachers
                  </Link>
                </li>
                <li>
                  <Link href="/#for-parents" className="hover:text-[#26734D] transition-colors">
                    For parents
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">Account</p>
              <ul className="mt-3 space-y-2.5 text-[#55655C] dark:text-[#9EB0A6]">
                <li>
                  <Link href="/login" className="hover:text-[#26734D] transition-colors">
                    Log in
                  </Link>
                </li>
                <li>
                  <Link href="/signup" className="hover:text-[#26734D] transition-colors">
                    Create coaching account
                  </Link>
                </li>
                <li>
                  <Link href="/forgot-password" className="hover:text-[#26734D] transition-colors">
                    Forgot password
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-semibold text-[#202B25] dark:text-[#EDF3EF]">Legal</p>
              <ul className="mt-3 space-y-2.5 text-[#55655C] dark:text-[#9EB0A6]">
                <li>
                  <Link href="/privacy" className="hover:text-[#26734D] transition-colors">
                    Privacy policy
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-[#26734D] transition-colors">
                    Terms and conditions
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E2E7E4] dark:border-[#25342C] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#55655C] dark:text-[#9EB0A6]">
          <p>© {new Date().getFullYear()} ClassPulse. All rights reserved.</p>
          <p>Designed for coaching institutes across India.</p>
        </div>
      </div>
    </footer>
  );
}
