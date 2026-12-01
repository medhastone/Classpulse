'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bell,
  BookOpen,
  CalendarCheck,
  CalendarClock,
  CheckSquare,
  ClipboardList,
  FileText,
  GraduationCap,
  History,
  Home,
  LogOut,
  Menu,
  Moon,
  PhoneCall,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sun,
  UserCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { PWAInstallButton } from '@/components/pwa/PWAInstallButton';
import type { AppRole } from '@/lib/types';

interface NavItem {
  label: string;
  shortLabel: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  mobilePrimary?: boolean;
}

const OWNER_NAV: NavItem[] = [
  { label: 'Home', shortLabel: 'Home', href: '/app/owner', icon: Home, mobilePrimary: true },
  { label: 'Students', shortLabel: 'Students', href: '/app/owner/students', icon: GraduationCap, mobilePrimary: true },
  { label: 'Parents', shortLabel: 'Parents', href: '/app/owner/parents', icon: Users },
  { label: 'Teachers', shortLabel: 'Teachers', href: '/app/owner/teachers', icon: UserCheck },
  { label: 'Classes and batches', shortLabel: 'Batches', href: '/app/owner/batches', icon: BookOpen, mobilePrimary: true },
  { label: 'Attendance', shortLabel: 'Attendance', href: '/app/owner/attendance', icon: CheckSquare, mobilePrimary: true },
  { label: 'Reports', shortLabel: 'Reports', href: '/app/owner/reports', icon: BarChart3 },
  { label: 'Notifications', shortLabel: 'Alerts', href: '/app/owner/notifications', icon: Bell },
  { label: 'Settings', shortLabel: 'Settings', href: '/app/owner/settings', icon: Settings },
];

const TEACHER_NAV: NavItem[] = [
  { label: 'Home', shortLabel: 'Home', href: '/app/teacher', icon: Home, mobilePrimary: true },
  { label: 'My batches', shortLabel: 'Batches', href: '/app/teacher/batches', icon: BookOpen, mobilePrimary: true },
  { label: 'Take attendance', shortLabel: 'Mark', href: '/app/teacher/take-attendance', icon: CheckSquare, mobilePrimary: true },
  { label: "Today's classes", shortLabel: 'Today', href: '/app/teacher/today', icon: CalendarClock, mobilePrimary: true },
  { label: 'Attendance history', shortLabel: 'History', href: '/app/teacher/history', icon: History },
  { label: 'Leave requests', shortLabel: 'Leave', href: '/app/teacher/leaves', icon: FileText },
  { label: 'Parent follow-ups', shortLabel: 'Follow-ups', href: '/app/teacher/followups', icon: PhoneCall },
];

const PARENT_NAV: NavItem[] = [
  { label: 'Home', shortLabel: 'Home', href: '/app/parent', icon: Home, mobilePrimary: true },
  { label: 'My children', shortLabel: 'Children', href: '/app/parent/children', icon: GraduationCap },
  { label: "Today's attendance", shortLabel: 'Today', href: '/app/parent/today', icon: CalendarCheck, mobilePrimary: true },
  { label: 'Attendance history', shortLabel: 'History', href: '/app/parent/history', icon: ClipboardList, mobilePrimary: true },
  { label: 'Leave requests', shortLabel: 'Leave', href: '/app/parent/leaves', icon: FileText, mobilePrimary: true },
  { label: 'Notifications', shortLabel: 'Alerts', href: '/app/parent/notifications', icon: Bell },
  { label: 'Profile', shortLabel: 'Profile', href: '/app/parent/profile', icon: UserCircle },
];

function getNavForRole(role: AppRole): NavItem[] {
  if (role === 'teacher') return TEACHER_NAV;
  if (role === 'parent') return PARENT_NAV;
  return OWNER_NAV;
}

export function AppShell({
  role,
  title,
  children,
}: {
  role: AppRole;
  title: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    authLoading,
    isAuthenticated,
    isDemoMode,
    userProfile,
    institute,
    teachers,
    parents,
    activeTeacherId,
    setActiveTeacherId,
    activeParentId,
    setActiveParentId,
    setActiveRole,
    enterDemoMode,
    demoAccounts,
    currentDemoAccount,
    theme,
    toggleTheme,
    resetDemoData,
    signOutAll,
    notifications,
  } = useApp();

  const [moreOpen, setMoreOpen] = useState(false);

  // Enforce strict role route guard for real authenticated users
  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.replace('/login');
      return;
    }
    if (!authLoading && isAuthenticated && !isDemoMode) {
      if (!institute) {
        router.replace('/app');
        return;
      }
      if (userProfile && userProfile.role !== 'owner' && userProfile.role !== role) {
        router.replace(`/app/${userProfile.role}`);
        return;
      }
    }
    setActiveRole(role);
  }, [authLoading, isAuthenticated, isDemoMode, institute, userProfile, role, router, setActiveRole]);

  const canSwitchRoles = isDemoMode || !userProfile || userProfile.role === 'owner';

  const navItems = getNavForRole(role);
  const mobilePrimaryItems = navItems.filter((item) => item.mobilePrimary).slice(0, 4);
  const unreadNotificationsCount = notifications.filter((n) => !n.read).length;

  const isPathActive = (href: string) => {
    if (href === `/app/${role}`) {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleRoleSwitch = (nextRole: AppRole) => {
    if (isDemoMode) {
      const targetAcc = demoAccounts.find((a) => a.role === nextRole);
      enterDemoMode(nextRole, targetAcc?.recordId);
    } else {
      setActiveRole(nextRole);
    }
    setMoreOpen(false);
    router.push(`/app/${nextRole}`);
  };

  const handleSignOut = async () => {
    setMoreOpen(false);
    await signOutAll();
    router.push('/');
  };

  if (authLoading || (!isAuthenticated && !isDemoMode)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F7F8F6] dark:bg-[#101714]">
        <div className="text-center">
          <div className="mx-auto h-8 w-8 rounded-full border-2 border-[#26734D] border-t-transparent animate-spin" />
          <p className="mt-3 text-sm text-[#55655C] dark:text-[#9EB0A6]">Opening ClassPulse...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F8F6] dark:bg-[#101714] text-[#202B25] dark:text-[#EDF3EF] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C] z-30">
        <div className="px-5 py-5 border-b border-[#E2E7E4] dark:border-[#25342C]">
          <Link
            href={`/app/${role}`}
            className="font-display text-xl font-bold tracking-tight text-[#26734D] dark:text-[#57B786]"
          >
            ClassPulse
          </Link>
          <p className="mt-1 text-xs text-[#55655C] dark:text-[#9EB0A6] truncate">
            {institute?.name || 'Coaching Workspace'}
          </p>
        </div>

        {/* Role Switcher / Account Identity */}
        <div className="px-4 pt-4 pb-2">
          {canSwitchRoles ? (
            <>
              <p className="px-1 text-xs font-medium text-[#55655C] dark:text-[#9EB0A6] mb-1.5">
                {isDemoMode ? 'Test Demo Account Role' : 'Preview role'}
              </p>
              <div className="grid grid-cols-3 gap-1 rounded-xl bg-[#F0F3EE] dark:bg-[#101714] p-1">
                {(['owner', 'teacher', 'parent'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRoleSwitch(r)}
                    className={`rounded-lg py-1.5 text-xs font-medium capitalize transition-colors ${
                      role === r
                        ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                        : 'text-[#55655C] dark:text-[#9EB0A6] hover:text-[#202B25] dark:hover:text-[#EDF3EF]'
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              {role === 'teacher' && teachers.length > 0 && (
                <select
                  aria-label="Viewing as teacher"
                  value={activeTeacherId}
                  onChange={(e) => setActiveTeacherId(e.target.value)}
                  className="mt-2 w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none"
                >
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      Teacher: {t.fullName}
                    </option>
                  ))}
                </select>
              )}

              {role === 'parent' && parents.length > 0 && (
                <select
                  aria-label="Viewing as parent"
                  value={activeParentId}
                  onChange={(e) => setActiveParentId(e.target.value)}
                  className="mt-2 w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none"
                >
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>
                      Parent: {p.fullName}
                    </option>
                  ))}
                </select>
              )}
            </>
          ) : (
            <div className="rounded-xl bg-[#ECF5F0] dark:bg-[#1A3326] px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#26734D] dark:text-[#63C794] capitalize">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{userProfile?.role} Account</span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] truncate">
                {userProfile?.fullName}
              </p>
            </div>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {navItems.map((item) => {
            const active = isPathActive(item.href);
            const Icon = item.icon;
            const showCount = item.label === 'Notifications' && unreadNotificationsCount > 0;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#ECF5F0] dark:bg-[#1A3326] text-[#26734D] dark:text-[#63C794]'
                    : 'text-[#3F4E46] dark:text-[#B8C7BE] hover:bg-[#F3F6F3] dark:hover:bg-[#1E2B24]'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {showCount && (
                  <span className="text-xs font-semibold tabular-nums text-[#26734D] dark:text-[#63C794]">
                    {unreadNotificationsCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Sidebar Controls */}
        <div className="p-4 border-t border-[#E2E7E4] dark:border-[#25342C] space-y-2">
          <PWAInstallButton fullWidth />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#F3F6F3] dark:hover:bg-[#1E2B24] transition-colors min-h-[40px]"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              <span>{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs font-medium text-[#55655C] dark:text-[#9EB0A6] hover:text-[#C4332B] hover:border-red-200 dark:hover:border-red-900/50 transition-colors min-h-[40px]"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile Top App Bar (56px, large readable title + quick menu & theme buttons) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 bg-white/95 dark:bg-[#17211C]/95 backdrop-blur-md border-b border-[#E2E7E4] dark:border-[#25342C] px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href={`/app/${role}`}
              className="font-display text-lg font-bold text-[#26734D] dark:text-[#57B786] shrink-0"
            >
              ClassPulse
            </Link>
            <span className="text-[#C6D0CA] dark:text-[#35483E] font-medium" aria-hidden="true">
              /
            </span>
            <span className="text-base font-semibold text-[#202B25] dark:text-[#EDF3EF] truncate">
              {title}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Switch light or dark theme"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[#55655C] dark:text-[#9EB0A6] hover:bg-[#F0F4F1] dark:hover:bg-[#25342C]"
            >
              {theme === 'light' ? <Moon className="h-5 w-5" /> : <Sun className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-label="Open navigation and role switcher"
              className="flex h-11 px-3 items-center justify-center gap-1.5 rounded-xl bg-[#ECF5F0] dark:bg-[#1A3326] text-xs font-bold text-[#26734D] dark:text-[#63C794] capitalize"
            >
              <Menu className="h-4 w-4 shrink-0" />
              <span>{role}</span>
            </button>
          </div>
        </header>

        {/* Desktop Subtle Top Bar */}
        <div className="hidden lg:flex h-16 items-center justify-between border-b border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C] px-8">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#55655C] dark:text-[#9EB0A6] capitalize font-medium">{role} area</span>
            <span className="text-[#C6D0CA] dark:text-[#35483E]" aria-hidden="true">
              /
            </span>
            <h1 className="font-display text-lg font-bold text-[#202B25] dark:text-[#EDF3EF] truncate">
              {title}
            </h1>
          </div>
          <div className="flex items-center gap-4 text-sm font-medium text-[#55655C] dark:text-[#9EB0A6]">
            <span>{institute?.name}</span>
            {institute?.academicSession && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">Session {institute.academicSession}</span>
              </>
            )}
          </div>
        </div>

        {/* Scrollable Workspace Body */}
        <main className="flex-1 mx-auto w-full max-w-6xl px-3.5 sm:px-6 lg:px-8 py-5 sm:py-6 pb-28 lg:pb-10">
          {/* Mobile-Friendly Demo Account Banner showing active Demo Role Identity & 1-Tap Role Switcher */}
          {isDemoMode && (
            <div className="mb-6 rounded-2xl bg-[#ECF5F0] dark:bg-[#162C21] border border-[#C7E0D2] dark:border-[#274B38] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div className="text-sm text-[#202B25] dark:text-[#EDF3EF] space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#26734D] dark:text-[#63C794] uppercase tracking-wider text-xs">
                    Demo Account ({role})
                  </span>
                  <span className="font-bold text-base">
                    {currentDemoAccount?.fullName} ({currentDemoAccount?.phone})
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#4A5A51] dark:text-[#B0C2B8]">
                  {currentDemoAccount?.subtitle} · Sample data stays in this browser only.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center sm:gap-2">
                  {(['owner', 'teacher', 'parent'] as const).map((r) => {
                    const acc = demoAccounts.find((a) => a.role === r);
                    return (
                      <button
                        key={r}
                        type="button"
                        onClick={() => handleRoleSwitch(r)}
                        className={`rounded-xl px-2.5 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors min-h-[42px] capitalize text-center ${
                          role === r
                            ? 'bg-[#26734D] text-white shadow-xs'
                            : 'bg-white dark:bg-[#17211C] border border-[#C7E0D2] dark:border-[#274B38] text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D]'
                        }`}
                      >
                        {r}: {acc?.fullName.split(' ')[0]}
                      </button>
                    );
                  })}
                </div>
                <button
                  type="button"
                  onClick={resetDemoData}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white dark:bg-[#17211C] border border-[#C7E0D2] dark:border-[#274B38] px-3 py-2 text-xs sm:text-sm font-semibold text-[#55655C] dark:text-[#9EB0A6] hover:text-[#202B25] min-h-[42px]"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset Demo
                </button>
              </div>
            </div>
          )}

          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (Strictly <= 5 primary items, 64px height) */}
      <nav
        aria-label="Primary mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 dark:bg-[#17211C]/95 backdrop-blur-md border-t border-[#E2E7E4] dark:border-[#25342C]"
      >
        <div className="grid h-full grid-cols-5 items-center">
          {mobilePrimaryItems.map((item) => {
            const active = isPathActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex flex-col items-center justify-center h-full px-1 transition-colors ${
                  active
                    ? 'text-[#26734D] dark:text-[#63C794] font-bold'
                    : 'text-[#4A5A51] dark:text-[#B0C2B8] font-medium'
                }`}
              >
                {active && (
                  <span
                    className="absolute top-0 inset-x-3 h-0.5 rounded-b-full bg-[#26734D] dark:bg-[#63C794]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="h-5 w-5 shrink-0" />
                <span className="mt-1 text-xs leading-none truncate max-w-full">
                  {item.shortLabel}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            className={`relative flex flex-col items-center justify-center h-full px-1 transition-colors ${
              moreOpen
                ? 'text-[#26734D] dark:text-[#63C794] font-bold'
                : 'text-[#4A5A51] dark:text-[#B0C2B8] font-medium'
            }`}
          >
            <Menu className="h-5 w-5 shrink-0" />
            <span className="mt-1 text-xs leading-none">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile More & Role Switcher Sheet */}
      {moreOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="More navigation and role options"
        >
          <div className="fixed inset-0" onClick={() => setMoreOpen(false)} aria-hidden="true" />
          <div className="relative z-10 w-full max-h-[88vh] overflow-y-auto rounded-t-3xl bg-white dark:bg-[#17211C] border-t border-[#E2E7E4] dark:border-[#25342C] p-5 pb-8">
            <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-[#D5DDD8] dark:bg-[#2E3F36]" />
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-lg font-bold text-[#202B25] dark:text-[#EDF3EF]">
                  {institute?.name || 'ClassPulse'}
                </p>
                <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] capitalize">{role} menu</p>
              </div>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close menu"
                className="flex h-11 w-11 items-center justify-center rounded-xl text-[#55655C] hover:bg-[#F0F4F1] dark:hover:bg-[#25342C]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {canSwitchRoles && (
              <div className="mb-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6] mb-2">
                  {isDemoMode ? 'Test Demo Account Role' : 'Switch view'}
                </p>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#F0F3EE] dark:bg-[#101714] p-1.5">
                  {(['owner', 'teacher', 'parent'] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => handleRoleSwitch(r)}
                      className={`rounded-lg py-2.5 text-sm font-semibold capitalize min-h-[44px] ${
                        role === r
                          ? 'bg-white dark:bg-[#24342B] text-[#202B25] dark:text-[#EDF3EF] shadow-xs'
                          : 'text-[#55655C] dark:text-[#9EB0A6]'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                {role === 'teacher' && teachers.length > 0 && (
                  <select
                    aria-label="Viewing as teacher"
                    value={activeTeacherId}
                    onChange={(e) => setActiveTeacherId(e.target.value)}
                    className="mt-2.5 w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-3 text-base font-medium text-[#202B25] dark:text-[#EDF3EF] min-h-[48px]"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        Teacher: {t.fullName}
                      </option>
                    ))}
                  </select>
                )}

                {role === 'parent' && parents.length > 0 && (
                  <select
                    aria-label="Viewing as parent"
                    value={activeParentId}
                    onChange={(e) => setActiveParentId(e.target.value)}
                    className="mt-2.5 w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-3 text-base font-medium text-[#202B25] dark:text-[#EDF3EF] min-h-[48px]"
                  >
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>
                        Parent: {p.fullName}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              {navItems.map((item) => {
                const active = isPathActive(item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-3.5 rounded-xl px-4 py-3.5 text-base font-semibold min-h-[52px] ${
                      active
                        ? 'bg-[#ECF5F0] dark:bg-[#1A3326] text-[#26734D] dark:text-[#63C794]'
                        : 'text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#F3F6F3] dark:hover:bg-[#1E2B24]'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>

            <div className="mt-5 pt-4 border-t border-[#E2E7E4] dark:border-[#25342C] space-y-2.5">
              <PWAInstallButton fullWidth />
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] py-3.5 text-base font-semibold text-[#C4332B] min-h-[50px]"
              >
                <LogOut className="h-5 w-5" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
