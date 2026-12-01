import React from 'react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] dark:bg-[#101714]">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 sm:p-10 space-y-6">
          <div>
            <p className="text-sm font-medium text-[#26734D] dark:text-[#63C794]">Last updated: November 2026</p>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
              Privacy Policy
            </h1>
            <p className="mt-3 text-base text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              ClassPulse helps coaching institutes keep accurate attendance records and share timely
              updates with parents. We handle student, parent, and teacher data with strict care.
            </p>
          </div>

          <section className="space-y-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-6">
            <h2 className="font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              1. Information We Collect
            </h2>
            <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              We store only the information needed to run your coaching institute: institute name
              and contact details, teacher names and phone numbers, student names and batch
              enrollments, parent contact numbers, daily attendance logs, leave requests, and
              parent-teacher messages.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-6">
            <h2 className="font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              2. How Information Is Used
            </h2>
            <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Your data is used strictly to record class attendance, send attendance and leave
              updates to parents, generate institute attendance reports, and help teachers complete
              follow-up calls. We never sell student or parent phone numbers to third parties.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-6">
            <h2 className="font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              3. Access Control & Security
            </h2>
            <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Each coaching institute’s records are isolated to its authorized owner, assigned
              teachers, and linked parents. Demo Mode stores sample data only in your browser and
              does not upload it to our cloud database.
            </p>
          </section>

          <section className="space-y-2 border-t border-[#E2E7E4] dark:border-[#25342C] pt-6">
            <h2 className="font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              4. Data Removal
            </h2>
            <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Coaching owners can edit or delete student, parent, teacher, and batch records at any
              time from their ClassPulse dashboard.
            </p>
          </section>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
