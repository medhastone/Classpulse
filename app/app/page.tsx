'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, KeyRound, LogOut } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { isValidPhone, SCHEMA_LIMITS } from '@/lib/validation';

interface PendingInstituteDraft {
  name?: string;
  city?: string;
  phone?: string;
  ownerName?: string;
}

function readPendingInstituteDraft(): PendingInstituteDraft {
  if (typeof window === 'undefined') return {};
  const pendingRaw = localStorage.getItem('classpulse_pending_institute');
  if (!pendingRaw) return {};
  try {
    return JSON.parse(pendingRaw) as PendingInstituteDraft;
  } catch {
    return {};
  }
}

export default function AppEntryPage() {
  const router = useRouter();
  const {
    authLoading,
    dataLoading,
    isAuthenticated,
    isDemoMode,
    firebaseUser,
    userProfile,
    institute,
    activeRole,
    createInstitute,
    claimInvitationAccount,
    signOutAll,
  } = useApp();

  const [mode, setMode] = useState<'owner' | 'invite'>('owner');
  const [initialDraft] = useState<PendingInstituteDraft>(readPendingInstituteDraft);
  const [name, setName] = useState(initialDraft.name || '');
  const [city, setCity] = useState(initialDraft.city || '');
  const [phone, setPhone] = useState(initialDraft.phone || '');
  const [address, setAddress] = useState('');
  const [ownerNameInput, setOwnerNameInput] = useState<string | null>(
    initialDraft.ownerName ? initialDraft.ownerName : null
  );
  const [academicSession, setAcademicSession] = useState('2026–27');
  const [loadSampleData, setLoadSampleData] = useState(true);

  // Invitation claim state for users who signed in with Google first
  const [inviteCode, setInviteCode] = useState('');
  const [memberPhone, setMemberPhone] = useState('');

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const ownerName = ownerNameInput ?? firebaseUser?.displayName ?? '';

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('classpulse_pending_institute');
    }
  }, []);

  useEffect(() => {
    if (authLoading || dataLoading) return;
    if (!isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (isDemoMode || institute) {
      const targetRole = !isDemoMode && userProfile ? userProfile.role : activeRole;
      router.replace(`/app/${targetRole}`);
    }
  }, [authLoading, dataLoading, isAuthenticated, isDemoMode, institute, userProfile, activeRole, router]);

  const handleOwnerSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (name.trim().length < SCHEMA_LIMITS.INSTITUTE_NAME_MIN) {
      setError('Please enter your coaching institute name.');
      return;
    }
    if (city.trim().length < SCHEMA_LIMITS.CITY_MIN) {
      setError('Please enter your city.');
      return;
    }
    if (!isValidPhone(phone)) {
      setError('Please enter a valid contact phone number.');
      return;
    }
    if (ownerName.trim().length < SCHEMA_LIMITS.FULL_NAME_MIN) {
      setError('Please enter the owner name.');
      return;
    }

    setSaving(true);
    const ok = await createInstitute({
      name,
      city,
      phone,
      address,
      ownerName,
      academicSession,
      loadSampleData,
    });
    setSaving(false);
    if (ok) {
      router.push('/app/owner');
    }
  };

  const handleInviteClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (inviteCode.trim().length < SCHEMA_LIMITS.INVITE_CODE_MIN) {
      setError('Please enter your invitation code.');
      return;
    }
    if (!isValidPhone(memberPhone)) {
      setError('Please enter the mobile number registered with your coaching institute.');
      return;
    }
    setSaving(true);
    const res = await claimInvitationAccount({
      inviteCode,
      fullName: ownerName || 'ClassPulse Member',
      phone: memberPhone,
      email: firebaseUser?.email || '',
    });
    setSaving(false);
    if (res.ok && res.role) {
      router.push(`/app/${res.role}`);
    } else if (res.message) {
      setError(res.message);
    }
  };

  if (authLoading || dataLoading || !isAuthenticated || isDemoMode || institute) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8F6] dark:bg-[#101714]">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 rounded-full border-2 border-[#26734D] border-t-transparent animate-spin" />
          <p className="mt-3 text-sm text-[#55655C] dark:text-[#9EB0A6]">
            Preparing your ClassPulse workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F6] dark:bg-[#101714] px-4 py-10 flex flex-col items-center justify-center">
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <span className="font-display text-lg font-bold text-[#26734D] dark:text-[#63C794]">
            ClassPulse
          </span>
          <button
            type="button"
            onClick={async () => {
              await signOutAll();
              router.push('/');
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55655C] hover:text-[#C4332B]"
          >
            <LogOut className="h-3.5 w-3.5" />
            Log out
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#ECEFE9] dark:bg-[#101714] p-1 mt-5">
          <button
            type="button"
            onClick={() => {
              setMode('owner');
              setError('');
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
              mode === 'owner'
                ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                : 'text-[#55655C] dark:text-[#9EB0A6]'
            }`}
          >
            <Building2 className="h-4 w-4 shrink-0" />
            <span>New Coaching Owner</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('invite');
              setError('');
            }}
            className={`inline-flex items-center justify-center gap-2 rounded-lg py-2 px-3 text-xs sm:text-sm font-medium transition-colors min-h-[40px] ${
              mode === 'invite'
                ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                : 'text-[#55655C] dark:text-[#9EB0A6]'
            }`}
          >
            <KeyRound className="h-4 w-4 shrink-0" />
            <span>Teacher / Parent Invite</span>
          </button>
        </div>

        {error && (
          <div className="mt-5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 px-4 py-3 text-sm text-[#C4332B] dark:text-[#F0726B]">
            {error}
          </div>
        )}

        {mode === 'owner' ? (
          <>
            <h1 className="mt-5 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
              Set up your coaching institute
            </h1>
            <p className="mt-1.5 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Enter your institute details once. Every coaching institute has isolated, private records.
            </p>

            <form onSubmit={handleOwnerSetup} className="mt-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                  Coaching institute name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={SCHEMA_LIMITS.INSTITUTE_NAME_MAX}
                  placeholder="e.g. Vidya Sagar Coaching"
                  required
                  className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                    Owner name *
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerNameInput(e.target.value)}
                    maxLength={SCHEMA_LIMITS.FULL_NAME_MAX}
                    placeholder="e.g. Ramesh Kulkarni"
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
                    Academic session *
                  </label>
                  <input
                    type="text"
                    value={academicSession}
                    onChange={(e) => setAcademicSession(e.target.value)}
                    maxLength={SCHEMA_LIMITS.SESSION_MAX}
                    placeholder="2026–27"
                    required
                    className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] mb-1.5">
                  Institute address (optional)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={SCHEMA_LIMITS.ADDRESS_MAX}
                  placeholder="Building, street, locality"
                  className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                />
              </div>

              <label className="flex items-start gap-3 rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={loadSampleData}
                  onChange={(e) => setLoadSampleData(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#C6D0CA] text-[#26734D] focus:ring-[#26734D]"
                />
                <span className="text-sm text-[#202B25] dark:text-[#EDF3EF]">
                  Add starter batches, teachers, and students so I can try attendance right away{' '}
                  <span className="block text-xs text-[#55655C] dark:text-[#9EB0A6] mt-0.5">
                    You can edit or remove these records anytime.
                  </span>
                </span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-[#26734D] py-3 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 transition-colors min-h-[48px]"
              >
                {saving ? 'Creating coaching workspace...' : 'Create coaching workspace'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="mt-5 font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
              Link to your coaching institute
            </h1>
            <p className="mt-1.5 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              Enter the invitation code shared by your coaching institute to link your Teacher or Parent profile.
            </p>

            <form onSubmit={handleInviteClaim} className="mt-6 space-y-4">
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

              <button
                type="submit"
                disabled={saving}
                className="w-full rounded-xl bg-[#26734D] py-3 text-sm font-medium text-white hover:bg-[#1E5C3D] disabled:opacity-60 transition-colors min-h-[48px]"
              >
                {saving ? 'Linking account...' : 'Link & open workspace'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
