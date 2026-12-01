'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { useApp } from '@/context/AppContext';

export default function ForgotPasswordPage() {
  const { sendResetEmail } = useApp();

  const [identifier, setIdentifier] = useState('');
  const [status, setStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    if (!identifier.trim()) {
      setStatus({ type: 'error', text: 'Please enter your email address or mobile number.' });
      return;
    }

    setLoading(true);
    const res = await sendResetEmail(identifier);
    setLoading(false);
    setStatus({
      type: res.ok ? 'success' : 'error',
      text: res.message || (res.ok ? 'Reset instructions sent.' : 'Could not send reset email.'),
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] dark:bg-[#101714]">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-md px-4 py-12 sm:py-16">
        <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 sm:p-8">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to log in
          </Link>

          <h1 className="mt-4 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Reset your password
          </h1>
          <p className="mt-1.5 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
            Enter the email address or mobile number linked to your ClassPulse account to receive password reset instructions.
          </p>

          {status && (
            <div
              className={`mt-5 rounded-xl border px-4 py-3 text-sm leading-relaxed flex items-start gap-2.5 ${
                status.type === 'success'
                  ? 'bg-[#ECF5F0] dark:bg-[#162C21] border-[#C7E0D2] dark:border-[#274B38] text-[#1E5C3D] dark:text-[#7AD5A6]'
                  : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 text-[#C4332B] dark:text-[#F0726B]'
              }`}
            >
              {status.type === 'success' && <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />}
              <span>{status.text}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                Mobile number or email address
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="+91 98220 41208 or owner@coaching.in"
                required
                className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#26734D] py-3 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 transition-colors min-h-[48px]"
            >
              {loading ? 'Sending reset link...' : 'Send password reset link'}
            </button>
          </form>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
