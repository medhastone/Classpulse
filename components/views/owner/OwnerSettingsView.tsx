'use client';

import React, { useState } from 'react';
import { Bell, Building2, Check, Clock, Copy, Globe, MessageCircle, Save } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function OwnerSettingsView() {
  const { institute, updateInstituteSettings } = useApp();
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const handleCopyCommand = (id: string, cmd: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(cmd);
      setCopiedCmd(id);
      setTimeout(() => setCopiedCmd(null), 2500);
    }
  };

  const [name, setName] = useState(institute?.name || '');
  const [city, setCity] = useState(institute?.city || '');
  const [phone, setPhone] = useState(institute?.phone || '');
  const [address, setAddress] = useState(institute?.address || '');
  const [ownerName, setOwnerName] = useState(institute?.ownerName || '');
  const [academicSession, setAcademicSession] = useState(institute?.academicSession || '2026–27');
  const [notifyOnAbsent, setNotifyOnAbsent] = useState(institute?.notifyOnAbsent ?? true);
  const [notifyOnLate, setNotifyOnLate] = useState(institute?.notifyOnLate ?? true);
  const [dailySummaryTime, setDailySummaryTime] = useState(institute?.dailySummaryTime || '07:30 PM');

  // Automated Notification & Timetable Confirmation Timing
  const [confirmationWindowMinutes, setConfirmationWindowMinutes] = useState<number>(
    institute?.confirmationWindowMinutes ?? 10
  );
  const [parentReplyTimeoutMinutes, setParentReplyTimeoutMinutes] = useState<number>(
    institute?.parentReplyTimeoutMinutes ?? 30
  );
  const [enableParentReplyReminder, setEnableParentReplyReminder] = useState<boolean>(
    institute?.enableParentReplyReminder ?? true
  );
  const [enablePushNotifications, setEnablePushNotifications] = useState<boolean>(
    institute?.enablePushNotifications ?? true
  );
  const [whatsappTemplateName, setWhatsappTemplateName] = useState<string>(
    institute?.whatsappTemplateName || 'classpulse_attendance_alert'
  );
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await updateInstituteSettings({
      name,
      city,
      phone,
      address,
      ownerName,
      academicSession,
      notifyOnAbsent,
      notifyOnLate,
      dailySummaryTime,
      confirmationWindowMinutes,
      parentReplyTimeoutMinutes,
      enableParentReplyReminder,
      enablePushNotifications,
      whatsappTemplateName,
    });
    setSaving(false);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#26734D] dark:text-emerald-400">
          Institute Configuration
        </p>
        <h1 className="text-2xl font-bold text-[#202B25] dark:text-white mt-0.5">
          Coaching & Notification Settings
        </h1>
        <p className="text-sm text-[#57685E] dark:text-slate-400">
          Update your coaching details, attendance confirmation periods, and parent notification rules.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8E4] dark:border-slate-800">
            <Building2 className="w-5 h-5 text-[#26734D] dark:text-emerald-400" />
            <h2 className="text-base font-bold text-[#202B25] dark:text-white">
              Coaching Profile
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Coaching Institute Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Owner / Director Name *
              </label>
              <input
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                City & State *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Contact Phone *
              </label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Academic Session
              </label>
              <input
                type="text"
                value={academicSession}
                onChange={(e) => setAcademicSession(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Daily Summary Report Time
              </label>
              <input
                type="text"
                value={dailySummaryTime}
                onChange={(e) => setDailySummaryTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Full Address
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
            />
          </div>
        </div>

        {/* Automatic Attendance Confirmation & Follow-up Timing */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8E4] dark:border-slate-800">
            <Clock className="w-5 h-5 text-[#26734D] dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-[#202B25] dark:text-white">
                Attendance Confirmation & Follow-up Timings
              </h2>
              <p className="text-xs text-[#57685E] dark:text-slate-400">
                Controls when teachers are reminded about incomplete attendance and when staff follow-up tasks open.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Attendance Confirmation Period (Minutes)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                value={confirmationWindowMinutes}
                onChange={(e) => setConfirmationWindowMinutes(Number(e.target.value) || 10)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
              <p className="text-[11px] text-[#57685E] dark:text-slate-400 mt-1">
                Default: 10 minutes after class starts. Unmarked students move to &ldquo;Attendance not marked&rdquo; and the teacher receives a reminder.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Parent Response Timeout (Minutes)
              </label>
              <input
                type="number"
                min={5}
                max={240}
                value={parentReplyTimeoutMinutes}
                onChange={(e) => setParentReplyTimeoutMinutes(Number(e.target.value) || 30)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              />
              <p className="text-[11px] text-[#57685E] dark:text-slate-400 mt-1">
                Default: 30 minutes after absence notification. If the parent has not replied, a staff follow-up task is created automatically.
              </p>
            </div>
          </div>
        </div>

        {/* Notification Channels & Templates */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[#E2E8E4] dark:border-slate-800">
            <Bell className="w-5 h-5 text-[#26734D] dark:text-emerald-400" />
            <h2 className="text-base font-bold text-[#202B25] dark:text-white">
              Parent Notification Rules & Channels
            </h2>
          </div>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyOnAbsent}
              onChange={(e) => setNotifyOnAbsent(e.target.checked)}
              className="mt-1 w-4 h-4 rounded accent-[#26734D]"
            />
            <div>
              <p className="text-sm font-semibold text-[#202B25] dark:text-white">
                Send structured parent notification on confirmed Absence
              </p>
              <p className="text-xs text-[#57685E] dark:text-slate-400">
                Includes 1-tap reply options: [My child is on leave], [My child is coming late], and [My child has reached coaching].
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyOnLate}
              onChange={(e) => setNotifyOnLate(e.target.checked)}
              className="mt-1 w-4 h-4 rounded accent-[#26734D]"
            />
            <div>
              <p className="text-sm font-semibold text-[#202B25] dark:text-white">
                Notify parents when a student arrives Late
              </p>
              <p className="text-xs text-[#57685E] dark:text-slate-400">
                Shares the exact arrival time recorded by the teacher.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={enableParentReplyReminder}
              onChange={(e) => setEnableParentReplyReminder(e.target.checked)}
              className="mt-1 w-4 h-4 rounded accent-[#26734D]"
            />
            <div>
              <p className="text-sm font-semibold text-[#202B25] dark:text-white">
                Send automatic Parent Reply Reminder when no response is received
              </p>
              <p className="text-xs text-[#57685E] dark:text-slate-400">
                Sends a gentle follow-up reminder to the parent along with opening a staff follow-up task.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={enablePushNotifications}
              onChange={(e) => setEnablePushNotifications(e.target.checked)}
              className="mt-1 w-4 h-4 rounded accent-[#26734D]"
            />
            <div>
              <p className="text-sm font-semibold text-[#202B25] dark:text-white">
                Enable Browser & PWA Push Notifications
              </p>
              <p className="text-xs text-[#57685E] dark:text-slate-400">
                Delivers real-time push alerts on devices where parents or teachers have granted notification permission.
              </p>
            </div>
          </label>

          <div className="pt-3 border-t border-[#E2E8E4] dark:border-slate-800">
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5 flex items-center gap-1.5">
              <MessageCircle className="w-3.5 h-3.5 text-[#26734D]" />
              Free Automatic WhatsApp Message Template Identifier
            </label>
            <input
              type="text"
              value={whatsappTemplateName}
              onChange={(e) => setWhatsappTemplateName(e.target.value)}
              placeholder="classpulse_attendance_alert"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-mono text-[#202B25] dark:text-white"
            />
            <p className="text-[11px] text-[#57685E] dark:text-slate-400 mt-1">
              100% Free-Tier Mode Active: No paid WhatsApp Business API subscription is required. ClassPulse automatically formats the structured absence alert and launches the free direct WhatsApp message upon saving attendance while respecting parent opt-in preferences.
            </p>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-sm font-semibold transition-colors"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* GitHub Repository & Automatic Website Hosting Panel */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-6 space-y-4">
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#E2E8E4] dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Globe className="w-5 h-5 text-[#26734D] dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-[#202B25] dark:text-white">
                GitHub Repository & Automatic Website Hosting
              </h2>
              <p className="text-xs text-[#57685E] dark:text-slate-400">
                Host ClassPulse for free from your GitHub repository. Every push to your main branch automatically builds and updates your live website.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#1E6B45] dark:text-emerald-400 whitespace-nowrap">
            Auto-Deploy Ready
          </span>
        </div>

        <div className="space-y-3 text-xs text-[#202B25] dark:text-slate-200">
          <div className="p-3.5 rounded-lg bg-[#F7F8F6] dark:bg-slate-800/60 border border-[#E2E8E4] dark:border-slate-700 space-y-2">
            <p className="font-semibold text-[#202B25] dark:text-white">
              Step 1 — Enable GitHub Pages in your repository (One-time setup)
            </p>
            <ol className="list-decimal list-inside space-y-1 text-[#57685E] dark:text-slate-300">
              <li>Open your repository on GitHub and click <strong>Settings</strong> &rarr; <strong>Pages</strong>.</li>
              <li>Under <strong>Build and deployment &rarr; Source</strong>, select <strong>GitHub Actions</strong>.</li>
              <li>The included workflow (<code className="font-mono text-[#26734D] dark:text-emerald-400">.github/workflows/deploy.yml</code>) will run automatically on every push.</li>
            </ol>
          </div>

          <div className="p-3.5 rounded-lg bg-[#F7F8F6] dark:bg-slate-800/60 border border-[#E2E8E4] dark:border-slate-700 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold text-[#202B25] dark:text-white">
                Step 2 — Push updates to deploy automatically
              </p>
              <button
                type="button"
                onClick={() =>
                  handleCopyCommand(
                    'git-push',
                    'git add .\ngit commit -m "Update ClassPulse"\ngit push -u origin main'
                  )
                }
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#D5DDD8] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#202B25] dark:text-slate-200 hover:bg-[#EDF1EE] dark:hover:bg-slate-800 transition-colors"
              >
                {copiedCmd === 'git-push' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#1E6B45]" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    Copy commands
                  </>
                )}
              </button>
            </div>
            <pre className="p-2.5 rounded-md bg-[#202B25] text-[#EDF3EF] font-mono text-[11px] overflow-x-auto leading-relaxed">
{`git add .
git commit -m "Update ClassPulse"
git push -u origin main`}
            </pre>
            <p className="text-[11px] text-[#57685E] dark:text-slate-400">
              As soon as you push to <code className="font-mono">main</code> or <code className="font-mono">master</code>, GitHub Actions builds the static website bundle and publishes it live within 1–2 minutes at zero cost.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
