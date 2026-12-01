import React from 'react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] dark:bg-[#101714]">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 sm:p-10 space-y-6">
          <div>
            <p className="text-sm font-medium text-[#26734D] dark:text-[#63C794]">Last updated: November 2026</p>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
              Terms and Conditions
            </h1>
            <p className="mt-3 text-base text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              These terms explain how coaching institute owners, teachers, and parents may use
              ClassPulse.
            </p>
          </div>

          <section className="space-y-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-6">
            <h2 className="font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              1. Institute Responsibilities
            </h2>
            <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Coaching owners are responsible for entering accurate student and parent contact
              information and ensuring parents are aware that attendance updates will be shared via
              ClassPulse.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-6">
            <h2 className="font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              2. Appropriate Communication
            </h2>
            <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Notifications and messages must be used strictly for attendance updates, class
              schedules, leave requests, and academic follow-ups—not unsolicited advertisements.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-6">
            <h2 className="font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              3. Account Security
            </h2>
            <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Keep your sign-in credentials private and remove inactive teachers from your staff
              list promptly when staff members leave your institute.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-6">
            <h2 className="font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              4. Service Availability
            </h2>
            <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              We aim to keep ClassPulse reliable every day of the academic year. Coaching owners
              can export attendance reports as CSV files at any time for offline record keeping.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
