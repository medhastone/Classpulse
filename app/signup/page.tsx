'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Building2, KeyRound } from 'lucide-react';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { useApp } from '@/context/AppContext';
import { isValidEmail, isValidPhone, SCHEMA_LIMITS } from '@/lib/validation';

function SignUpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    isAuthenticated,
    isDemoMode,
    signInWithGoogle,
    signUpWithEmail,
    claimInvitationAccount,
    enterDemoMode,
  } = useApp();

  const initialTab = searchParams.get('mode') === 'invite' ? 'invite' : 'owner';
  const [activeTab, setActiveTab] = useState<'owner' | 'invite'>(initialTab);

  // Owner onboarding state
  const [fullName, setFullName] = useState('');
  const [instituteName, setInstituteName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Teacher / Parent invitation claim state
  const [inviteCode, setInviteCode] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberPhone, setMemberPhone] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberPassword, setMemberPassword] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated && !isDemoMode) {
      router.replace('/app');
    }
  }, [isAuthenticated, isDemoMode, router]);

  const handleGoogleOwnerSignUp = async () => {
    setError('');
    if (instituteName.trim().length < SCHEMA_LIMITS.INSTITUTE_NAME_MIN) {
      setError('Please enter your coaching institute name below before creating an owner account.');
      return;
    }
    if (fullName.trim().length < SCHEMA_LIMITS.FULL_NAME_MIN) {
      setError('Please enter the owner’s full name below first.');
      return;
    }
    if (city.trim().length < SCHEMA_LIMITS.CITY_MIN) {
      setError('Please enter your coaching institute city below first.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid 10-digit mobile number below first.');
      return;
    }

    localStorage.setItem(
      'classpulse_pending_institute',
      JSON.stringify({
        name: instituteName.trim(),
        city: city.trim(),
        phone: phone.trim(),
        ownerName: fullName.trim(),
      })
    );
    setLoading(true);
    const ok = await signInWithGoogle();
    setLoading(false);
    if (ok) {
      router.push('/app');
    }
  };

  const handleOwnerEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (fullName.trim().length < SCHEMA_LIMITS.FULL_NAME_MIN) {
      setError('Please enter your full name.');
      return;
    }
    if (instituteName.trim().length < SCHEMA_LIMITS.INSTITUTE_NAME_MIN) {
      setError('Please enter your coaching institute name.');
      return;
    }
    if (city.trim().length < SCHEMA_LIMITS.CITY_MIN) {
      setError('Please enter your city.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!email.trim() || !isValidEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    const res = await signUpWithEmail(fullName, email, password, instituteName, city, phone);
    setLoading(false);
    if (res.ok) {
      router.push('/app');
    } else if (res.message) {
      setError(res.message);
    }
  };

  const handleClaimInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (inviteCode.trim().length < SCHEMA_LIMITS.INVITE_CODE_MIN) {
      setError('Please enter the invitation code shared by your coaching institute.');
      return;
    }
    if (memberName.trim().length < SCHEMA_LIMITS.FULL_NAME_MIN) {
      setError('Please enter your full name.');
      return;
    }
    if (!isValidPhone(memberPhone)) {
      setError('Please enter your 10-digit mobile number registered with the coaching institute.');
      return;
    }
    if (!isValidEmail(memberEmail)) {
      setError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (memberPassword.length < 6) {
      setError('Please choose a password with at least 6 characters.');
      return;
    }

    setLoading(true);
    const res = await claimInvitationAccount({
      inviteCode,
      fullName: memberName,
      phone: memberPhone,
      email: memberEmail,
      password: memberPassword,
    });
    setLoading(false);
    if (res.ok) {
      router.push(res.role ? `/app/${res.role}` : '/app');
    } else if (res.message) {
      setError(res.message);
    }
  };

  const fillDemoInvite = (role: 'teacher' | 'parent') => {
    setError('');
    setActiveTab('invite');
    if (role === 'teacher') {
      setInviteCode('TCH-PRIYA1');
      setMemberName('Priya Deshmukh');
      setMemberPhone('+91 98231 55210');
      setMemberEmail('priya.deshmukh@vidyasagar.in');
      setMemberPassword('demo123');
    } else {
      setInviteCode('PAR-SUNITA');
      setMemberName('Sunita Sharma');
      setMemberPhone('+91 98221 77412');
      setMemberEmail('sunita.sharma@gmail.com');
      setMemberPassword('demo123');
    }
  };

  return (
    <main className="flex-1 mx-auto w-full max-w-lg px-4 py-10 sm:py-14">
      <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 sm:p-8">
        {/* Account Type Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#ECEFE9] dark:bg-[#101714] p-1 mb-6">
          <button
            type="button"
            onClick={() => {
              setActiveTab('owner');
              setError('');
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs sm:text-sm font-medium transition-colors min-h-[42px] ${
              activeTab === 'owner'
                ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                : 'text-[#55655C] dark:text-[#9EB0A6]'
            }`}
          >
            <Building2 className="h-4 w-4 shrink-0" />
            <span>Coaching Owner</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('invite');
              setError('');
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2.5 px-3 text-xs sm:text-sm font-medium transition-colors min-h-[42px] ${
              activeTab === 'invite'
                ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                : 'text-[#55655C] dark:text-[#9EB0A6]'
            }`}
          >
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>Teacher / Parent Invite</span>
          </button>
        </div>

        {activeTab === 'owner' ? (
          <>
            <h1 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
              Create coaching owner account
            </h1>
            <p className="mt-1.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
              Complete your coaching institute onboarding details below to register a new institute workspace.
            </p>

            {error && (
              <div className="mt-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-[#C4332B] dark:text-[#F0726B] leading-relaxed">
                {error}
              </div>
            )}

            <form onSubmit={handleOwnerEmailSignUp} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                    Coaching institute name *
                  </label>
                  <input
                    type="text"
                    value={instituteName}
                    onChange={(e) => setInstituteName(e.target.value)}
                    maxLength={SCHEMA_LIMITS.INSTITUTE_NAME_MAX}
                    placeholder="e.g. Vidya Sagar Coaching"
                    required
                    className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                    Owner full name *
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    maxLength={SCHEMA_LIMITS.FULL_NAME_MAX}
                    placeholder="e.g. Ramesh Kulkarni"
                    required
                    className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                    City *
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    maxLength={SCHEMA_LIMITS.CITY_MAX}
                    placeholder="e.g. Pune"
                    required
                    className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                    Mobile number *
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={SCHEMA_LIMITS.PHONE_MAX}
                    placeholder="+91 98220 41208"
                    required
                    className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                  Email address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  maxLength={SCHEMA_LIMITS.EMAIL_MAX}
                  placeholder="owner@coaching.in"
                  required
                  className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                  Password *
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  minLength={6}
                  required
                  className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#26734D] py-3 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 transition-colors min-h-[48px]"
              >
                {loading ? 'Creating coaching account...' : 'Create coaching owner account'}
              </button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E2E7E4] dark:bg-[#25342C]" />
              <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">or after filling coaching details</span>
              <div className="h-px flex-1 bg-[#E2E7E4] dark:bg-[#25342C]" />
            </div>

            <button
              type="button"
              onClick={handleGoogleOwnerSignUp}
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-3 rounded-xl border border-[#D4DDD7] dark:border-[#2B3D34] bg-[#F7F8F6] dark:bg-[#101714] px-5 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#ECF1EC] dark:hover:bg-[#1E2B24] disabled:opacity-60 transition-colors min-h-[46px]"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.69 4.34-5.27 4.34-3.17 0-5.76-2.62-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.79 4.18 14.68 3.2 12.17 3.2 7.21 3.2 3.2 7.21 3.2 12.17s4.01 8.97 8.97 8.97c5.18 0 8.61-3.64 8.61-8.77 0-.59-.06-1.04-.14-1.27z"
                />
              </svg>
              Verify Owner Account with Google
            </button>
          </>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
              Activate Teacher or Parent account
            </h1>
            <p className="mt-1.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">
              Enter the secure invitation code and mobile number registered by your coaching institute.
            </p>

            <div className="mt-4 rounded-xl bg-[#ECF5F0]/80 dark:bg-[#1B2721] border border-[#CBE3D6] dark:border-[#25342C] p-3.5 space-y-2">
              <p className="text-xs font-medium text-[#1E5C3D] dark:text-[#63C794]">
                Want to test invitation linking right away?
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemoInvite('teacher')}
                  className="rounded-lg bg-white dark:bg-[#101714] border border-[#CBE3D6] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D]"
                >
                  Fill Teacher Invite (TCH-PRIYA1)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemoInvite('parent')}
                  className="rounded-lg bg-white dark:bg-[#101714] border border-[#CBE3D6] dark:border-[#25342C] px-2.5 py-1.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D]"
                >
                  Fill Parent Invite (PAR-SUNITA)
                </button>
              </div>
            </div>

            {error && (
              <div className="mt-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-[#C4332B] dark:text-[#F0726B] leading-relaxed">
                {error}
              </div>
            )}

            <form onSubmit={handleClaimInvite} className="mt-5 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                  Invitation code *
                </label>
                <input
                  type="text"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                  maxLength={SCHEMA_LIMITS.INVITE_CODE_MAX}
                  placeholder="e.g. TCH-PRIYA1 or PAR-SUNITA"
                  required
                  className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 font-mono text-sm uppercase text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                    Your full name *
                  </label>
                  <input
                    type="text"
                    value={memberName}
                    onChange={(e) => setMemberName(e.target.value)}
                    maxLength={SCHEMA_LIMITS.FULL_NAME_MAX}
                    placeholder="e.g. Priya Deshmukh"
                    required
                    className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                    Registered mobile number *
                  </label>
                  <input
                    type="tel"
                    value={memberPhone}
                    onChange={(e) => setMemberPhone(e.target.value)}
                    maxLength={SCHEMA_LIMITS.PHONE_MAX}
                    placeholder="+91 98231 55210"
                    required
                    className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                  Email address (optional)
                </label>
                <input
                  type="email"
                  value={memberEmail}
                  onChange={(e) => setMemberEmail(e.target.value)}
                  maxLength={SCHEMA_LIMITS.EMAIL_MAX}
                  placeholder="Optional email address"
                  className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                  Set password *
                </label>
                <input
                  type="password"
                  value={memberPassword}
                  onChange={(e) => setMemberPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  minLength={6}
                  required
                  className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#26734D] py-3 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 transition-colors min-h-[48px]"
              >
                {loading ? 'Linking account...' : 'Activate & link account'}
              </button>
            </form>
          </>
        )}

        <p className="mt-5 text-xs text-[#55655C] dark:text-[#9EB0A6] text-center leading-relaxed">
          By continuing, you agree to our{' '}
          <Link href="/terms" className="text-[#26734D] hover:underline">
            Terms and Conditions
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-[#26734D] hover:underline">
            Privacy Policy
          </Link>
          .
        </p>

        <div className="mt-5 pt-5 border-t border-[#E2E7E4] dark:border-[#25342C] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm">
          <span className="text-[#55655C] dark:text-[#9EB0A6]">
            Already have an account?{' '}
            <Link href="/login" className="font-medium text-[#26734D] hover:underline">
              Log in
            </Link>
          </span>
          <button
            type="button"
            onClick={() => {
              enterDemoMode('owner');
              router.push('/app/owner');
            }}
            className="font-medium text-[#26734D] dark:text-[#63C794] hover:underline text-left sm:text-right"
          >
            Test Demo Accounts
          </button>
        </div>
      </div>
    </main>
  );
}

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F6] dark:bg-[#101714]">
      <PublicHeader />
      <Suspense
        fallback={
          <div className="flex-1 flex items-center justify-center">
            <div className="h-8 w-8 rounded-full border-2 border-[#26734D] border-t-transparent animate-spin" />
          </div>
        }
      >
        <SignUpContent />
      </Suspense>
      <PublicFooter />
    </div>
  );
}
