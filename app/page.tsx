'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, Clock, PhoneCall, Users } from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { useApp } from '@/context/AppContext';
import type { AppRole } from '@/lib/types';

function SafeImage({
  src,
  alt,
  className,
  fallbackTitle,
  priority = false,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#E7EFEA] dark:bg-[#1A2D23] text-[#26734D] dark:text-[#63C794] p-8 text-center h-full w-full ${className || ''}`}
      >
        <Users className="h-8 w-8 mb-2" />
        <p className="text-sm font-medium">{fallbackTitle}</p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full">
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        loader={({ src: imageSrc }) => imageSrc}
        sizes="(max-width: 1024px) 100vw, 50vw"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className || 'object-cover'}
      />
    </div>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const { enterDemoMode, isAuthenticated, activeRole } = useApp();

  const handleOpenDemo = (role: AppRole) => {
    enterDemoMode(role);
    router.push(`/app/${role}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] dark:bg-[#101714] text-[#202B25] dark:text-[#EDF3EF]">
      <PublicHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-16 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-[#26734D] dark:text-[#63C794]">
                Every Class. Every Student. Every Parent Informed.
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-[#202B25] dark:text-[#EDF3EF] leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Coaching attendance in seconds, with parents informed right away.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#55655C] dark:text-[#9EB0A6] leading-relaxed max-w-xl">
                ClassPulse is built for small and medium coaching institutes across India. Manage
                students, teachers, and batches in one calm place—without spreadsheets or paper
                registers.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                {isAuthenticated ? (
                  <Link
                    href={`/app/${activeRole}`}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-6 py-3 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[48px] whitespace-nowrap"
                  >
                    Open my dashboard
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    href="/signup"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-6 py-3 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[48px] whitespace-nowrap"
                  >
                    Create coaching account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => handleOpenDemo('owner')}
                  className="inline-flex items-center justify-center rounded-xl bg-white dark:bg-[#17211C] border border-[#D4DDD7] dark:border-[#2B3D34] px-5 py-3 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#F0F4F1] dark:hover:bg-[#1E2B24] transition-colors min-h-[48px] whitespace-nowrap"
                >
                  Try sample coaching demo
                </button>

                <Link
                  href="/login"
                  className="px-2 py-2 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:underline whitespace-nowrap"
                >
                  Log in
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-[280px] sm:h-[360px] lg:h-full lg:min-h-[380px] overflow-hidden rounded-2xl border border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C]">
                <SafeImage
                  src="/images/hero-classroom.jpg"
                  alt="Indian coaching institute teacher addressing students in a bright classroom"
                  fallbackTitle="Modern Indian Coaching Classroom"
                  className="object-cover"
                  priority
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-Column Proof Strip */}
          <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5">
              <p className="font-display text-2xl font-bold tabular-nums text-[#202B25] dark:text-[#EDF3EF]">
                20 sec
              </p>
              <p className="mt-1 text-sm text-[#55655C] dark:text-[#9EB0A6]">
                Average time to mark a 40-student batch
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5">
              <p className="font-display text-2xl font-bold tabular-nums text-[#202B25] dark:text-[#EDF3EF]">
                Instant
              </p>
              <p className="mt-1 text-sm text-[#55655C] dark:text-[#9EB0A6]">
                Parent updates on arrival, late entry, or absence
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5">
              <p className="font-display text-2xl font-bold tabular-nums text-[#202B25] dark:text-[#EDF3EF]">
                3 views
              </p>
              <p className="mt-1 text-sm text-[#55655C] dark:text-[#9EB0A6]">
                Dedicated screens for owners, teachers, and parents
              </p>
            </div>
            <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5">
              <p className="font-display text-2xl font-bold tabular-nums text-[#202B25] dark:text-[#EDF3EF]">
                Phone ready
              </p>
              <p className="mt-1 text-sm text-[#55655C] dark:text-[#9EB0A6]">
                Installable app for Android, iPhone, and desktop
              </p>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="border-t border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C] py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#202B25] dark:text-[#EDF3EF]">
                Simple enough for every teacher and parent on day one.
              </h2>
              <p className="mt-3 text-base text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
                No training sessions needed. Every screen uses plain words like Students, Batches,
                Attendance, and Leave.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="border-t border-[#E2E7E4] dark:border-[#25342C] pt-5">
                <p className="text-sm font-semibold tabular-nums text-[#26734D] dark:text-[#63C794]">
                  01. Set up batches once
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                  Add classes, teachers, and students
                </h3>
                <p className="mt-2 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
                  Organize morning and evening batches by subject, class standard, timings, and
                  assigned teacher. Link each student to their parent’s mobile number.
                </p>
              </div>

              <div className="border-t border-[#E2E7E4] dark:border-[#25342C] pt-5">
                <p className="text-sm font-semibold tabular-nums text-[#26734D] dark:text-[#63C794]">
                  02. Mark attendance with one tap
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                  Present, Late, or Absent in seconds
                </h3>
                <p className="mt-2 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
                  Teachers open Today’s classes on their phone, mark everyone present with one tap,
                  flag late or absent students, and save with arrival times automatically recorded.
                </p>
              </div>

              <div className="border-t border-[#E2E7E4] dark:border-[#25342C] pt-5">
                <p className="text-sm font-semibold tabular-nums text-[#26734D] dark:text-[#63C794]">
                  03. Keep parents and staff aligned
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                  Timely alerts, replies, and follow-ups
                </h3>
                <p className="mt-2 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
                  Parents immediately see attendance status and can submit leave requests online.
                  Absences automatically appear in staff follow-up tasks so nobody slips through.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Role Deep-Dive Sections */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-16 space-y-16">
          {/* For Owners */}
          <div
            id="for-owners"
            className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 sm:p-10"
          >
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7">
                <p className="text-sm font-semibold text-[#26734D] dark:text-[#63C794]">
                  For coaching owners
                </p>
                <h2 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
                  See today’s full attendance picture without calling every classroom.
                </h2>
                <p className="mt-3 text-base text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
                  Know which batches have marked attendance, who is absent or late today, which
                  parents haven’t replied yet, and what follow-up calls your staff need to finish.
                </p>

                <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#202B25] dark:text-[#EDF3EF]">
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#26734D] shrink-0" />
                    <span>Live present, absent, and late counts</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#26734D] shrink-0" />
                    <span>Alerts for unmarked batches</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#26734D] shrink-0" />
                    <span>One-click CSV attendance reports</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-4 w-4 text-[#26734D] shrink-0" />
                    <span>Parent replies & staff call list</span>
                  </li>
                </ul>

                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => handleOpenDemo('owner')}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#26734D] px-5 py-2.5 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:bg-[#ECF5F0] dark:hover:bg-[#1A3326] transition-colors min-h-[44px]"
                  >
                    Preview Owner dashboard
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-4">
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Total students</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums">248</p>
                </div>
                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-4">
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Present today</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#1E7A4C] dark:text-[#4BC485]">
                    224
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-4">
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Absent today</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#C4332B] dark:text-[#F0726B]">
                    14
                  </p>
                </div>
                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-4">
                  <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Late arrivals</p>
                  <p className="mt-1 font-display text-2xl font-bold tabular-nums text-[#B86E00] dark:text-[#F0B44C]">
                    10
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* For Teachers & For Parents Split with Editorial Photos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
            <div
              id="for-teachers"
              className="flex flex-col rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] overflow-hidden"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E7EFEA] dark:bg-[#1A2D23]">
                <SafeImage
                  src="/images/teacher-desk.jpg"
                  alt="Coaching teacher marking daily class attendance on smartphone at classroom desk"
                  fallbackTitle="Fast Teacher Attendance"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <p className="text-sm font-semibold text-[#26734D] dark:text-[#63C794]">
                  For teachers and staff
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
                  Take attendance on your phone before the board is even wiped.
                </h3>
                <p className="mt-3 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed flex-1">
                  See your batches for today, mark attendance with large thumb-friendly buttons,
                  approve parent leave requests, and log quick parent follow-up calls in one place.
                </p>
                <div className="mt-6 flex items-center gap-4 text-xs text-[#55655C] dark:text-[#9EB0A6]">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[#26734D]" />
                    Auto arrival time
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5">
                    <PhoneCall className="h-4 w-4 text-[#26734D]" />
                    Tap-to-call parents
                  </span>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => handleOpenDemo('teacher')}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#26734D] px-5 py-2.5 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:bg-[#ECF5F0] dark:hover:bg-[#1A3326] transition-colors min-h-[44px]"
                  >
                    Preview Teacher view
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            <div
              id="for-parents"
              className="flex flex-col rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] overflow-hidden"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-[#E7EFEA] dark:bg-[#1A2D23]">
                <SafeImage
                  src="/images/parent-update.jpg"
                  alt="Indian parents smiling calmly while checking their child's coaching attendance update at home"
                  fallbackTitle="Reassured Parents"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-1 flex-col p-6 sm:p-8">
                <p className="text-sm font-semibold text-[#26734D] dark:text-[#63C794]">
                  For parents and guardians
                </p>
                <h3 className="mt-2 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
                  Peace of mind that your child reached coaching safely.
                </h3>
                <p className="mt-3 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed flex-1">
                  Check today’s class status and recorded arrival time, review monthly attendance
                  history for every child, reply to teacher messages, and request leave in seconds.
                </p>
                <div className="mt-6 flex items-center gap-4 text-xs text-[#55655C] dark:text-[#9EB0A6]">
                  <span>Clear arrival timestamps</span>
                  <span aria-hidden="true">·</span>
                  <span>Direct leave requests</span>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => handleOpenDemo('parent')}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#26734D] px-5 py-2.5 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:bg-[#ECF5F0] dark:hover:bg-[#1A3326] transition-colors min-h-[44px]"
                  >
                    Preview Parent view
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA Section */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-16">
          <div className="rounded-2xl bg-[#26734D] text-white px-6 py-10 sm:px-10 sm:py-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Ready to move past paper attendance registers?
              </h2>
              <p className="mt-2 text-base text-white/85 leading-relaxed">
                Set up your coaching institute in under two minutes, or try the live demo right now.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center rounded-xl bg-white px-6 py-3 text-sm font-semibold text-[#26734D] hover:bg-[#F2F6F3] transition-colors min-h-[48px] whitespace-nowrap"
              >
                Create coaching account
              </Link>
              <button
                type="button"
                onClick={() => handleOpenDemo('owner')}
                className="inline-flex items-center justify-center rounded-xl border border-white/35 px-5 py-3 text-sm font-medium text-white hover:bg-white/10 transition-colors min-h-[48px] whitespace-nowrap"
              >
                Explore Demo Mode
              </button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
