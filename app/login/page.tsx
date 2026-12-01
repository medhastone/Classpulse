'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { KeyRound, ShieldCheck, UserCheck, Users } from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { useApp } from '@/context/AppContext';
import type { DemoAccountProfile } from '@/lib/types';

export default function LoginPage() {
  const router = useRouter();
  const {
    isAuthenticated,
    isDemoMode,
    activeRole,
    demoAccounts,
    signInWithGoogle,
    signInWithEmail,
    enterDemoMode,
  } = useApp();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !isDemoMode) {
      router.replace('/app');
    }
  }, [isAuthenticated, isDemoMode, router]);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    const ok = await signInWithGoogle();
    setLoading(false);
    if (ok) {
      router.push('/app');
    }
  };

  const handleCredentialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your mobile number (or email address) and password.');
      return;
    }
    setLoading(true);
    const res = await signInWithEmail(identifier, password);
    setLoading(false);
    if (res.ok) {
      router.push(res.role ? `/app/${res.role}` : '/app');
    } else if (res.message) {
      setError(res.message);
    }
  };

  const handleDemoAccountLogin = (account: DemoAccountProfile) => {
    setIdentifier(account.phone);
    setPassword(account.password);
    enterDemoMode(account.role, account.recordId);
    router.push(`/app/${account.role}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] dark:bg-[#101714]">
      <PublicHeader />

      <main className="flex-1 mx-auto w-full max-w-xl px-4 py-10 sm:py-14 space-y-6">
        <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            Log in to ClassPulse
          </h1>
          <p className="mt-1.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
            Sign in with your mobile number or email address to access your coaching workspace.
          </p>

          {error && (
            <div className="mt-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-[#C4332B] dark:text-[#F0726B] leading-relaxed">
              {error}
            </div>
          )}

          <form onSubmit={handleCredentialLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                Mobile number or email address
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="+91 98220 41208 or owner@vidyasagar.in"
                required
                className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF]">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
                className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#26734D] py-3 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 transition-colors min-h-[48px]"
            >
              {loading ? 'Signing in...' : 'Log in'}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E2E7E4] dark:bg-[#25342C]" />
            <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">or</span>
            <div className="h-px flex-1 bg-[#E2E7E4] dark:bg-[#25342C]" />
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-[#D4DDD7] dark:border-[#2B3D34] bg-[#F7F8F6] dark:bg-[#101714] px-5 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#ECF1EC] dark:hover:bg-[#1E2B24] disabled:opacity-60 transition-colors min-h-[46px]"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.69 4.34-5.27 4.34-3.17 0-5.76-2.62-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.18 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.27z"
              />
            </svg>
            Continue with Google
          </button>

          <div className="mt-6 pt-5 border-t border-[#E2E7E4] dark:border-[#25342C] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
            <span className="text-[#55655C] dark:text-[#9EB0A6]">
              New coaching owner?{' '}
              <Link
                href="/signup"
                className="font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
              >
                Create coaching account
              </Link>
            </span>
            <Link
              href="/signup?mode=invite"
              className="inline-flex items-center gap-1 font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Have a Teacher or Parent invite code?
            </Link>
          </div>
        </div>

        {/* 3 Separate Role Demo Accounts Card */}
        <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              Test all 3 roles with separate demo accounts
            </h2>
            <p className="mt-1 text-xs text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Each demo account enforces strict role permissions (Owner sees the full institute, Teacher sees only assigned batches, Parent sees only linked children). Password for all demo accounts: <span className="font-mono font-semibold text-[#202B25] dark:text-[#EDF3EF]">demo123</span>
            </p>
          </div>

          <div className="space-y-3">
            {demoAccounts.map((acc) => {
              const RoleIcon =
                acc.role === 'owner'
                  ? ShieldCheck
                  : acc.role === 'teacher'
                    ? UserCheck
                    : Users;
              return (
                <div
                  key={acc.id}
                  className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#ECF5F0] dark:bg-[#1A3326] px-2 py-0.5 text-xs font-semibold capitalize text-[#26734D] dark:text-[#63C794]">
                        <RoleIcon className="h-3.5 w-3.5" />
                        {acc.role}
                      </span>
                      <span className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                        {acc.fullName}
                      </span>
                    </div>
                    <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                      Mobile: <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">{acc.phone}</span> · Email:{' '}
                      <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">{acc.email}</span>
                    </p>
                    <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">{acc.subtitle}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDemoAccountLogin(acc)}
                    className="rounded-xl bg-[#26734D] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[40px] whitespace-nowrap shrink-0"
                  >
                    Sign in as {acc.role}
                  </button>
                </div>
              );
            })}
          </div>

          {isDemoMode && (
            <div className="pt-2 text-center">
              <Link
                href={`/app/${activeRole}`}
                className="text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline"
              >
                Return to active {activeRole} workspace
              </Link>
            </div>
          )}
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
