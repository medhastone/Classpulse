'use client';

import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Clock,
  MessageSquare,
  Send,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { PARENT_STRUCTURED_REPLY_OPTIONS } from '@/lib/notification-engine';
import type { ParentReplyOptionKey } from '@/lib/types';

export function ParentNotificationsView() {
  const {
    parents,
    students,
    activeParentId,
    setActiveParentId,
    notifications,
    markNotificationRead,
    replyToNotification,
    addToast,
  } = useApp();

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [pushPermission, setPushPermission] = useState<string>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return window.Notification.permission;
    }
    return 'unsupported';
  });

  const currentParent = useMemo(
    () => parents.find((p) => p.id === activeParentId) || parents[0] || null,
    [parents, activeParentId]
  );

  const myStudentNames = useMemo(() => {
    if (!currentParent) return new Set<string>();
    return new Set(
      students.filter((s) => s.parentId === currentParent.id).map((s) => s.fullName)
    );
  }, [students, currentParent]);

  const myNotifications = useMemo(() => {
    return notifications
      .filter((n) => {
        if (n.recipientRole !== 'parent') return false;
        if (!currentParent) return true;
        return (
          n.parentId === currentParent.id ||
          n.parentId === '' ||
          myStudentNames.has(n.studentName)
        );
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [notifications, currentParent, myStudentNames]);

  const handleRequestPushPermission = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      addToast('info', 'Push notifications not supported on this browser');
      return;
    }
    try {
      const result = await window.Notification.requestPermission();
      setPushPermission(result);
      if (result === 'granted') {
        new window.Notification('ClassPulse Alerts Enabled', {
          body: 'You will now receive instant attendance alerts on this device.',
        });
        addToast('success', 'Push notifications enabled');
      } else {
        addToast('info', 'Push permission not granted', 'You will still receive all in-app updates.');
      }
    } catch {
      addToast('error', 'Could not enable browser push notifications');
    }
  };

  const handleStructuredReply = async (
    notifId: string,
    replyText: string,
    optionKey: ParentReplyOptionKey
  ) => {
    setSubmittingId(notifId);
    await replyToNotification(notifId, replyText, optionKey);
    setSubmittingId(null);
  };

  const handleCustomReply = async (notifId: string) => {
    const text = (replyDrafts[notifId] || '').trim();
    if (!text) return;
    setSubmittingId(notifId);
    const ok = await replyToNotification(notifId, text, 'custom');
    setSubmittingId(null);
    if (ok) {
      setReplyDrafts((prev) => ({ ...prev, [notifId]: '' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#26734D] dark:text-emerald-400">
            Parent Area · Attendance Updates & Alerts
          </p>
          <h1 className="text-2xl font-bold text-[#202B25] dark:text-white mt-0.5">
            Notifications & Quick Confirmations
          </h1>
          <p className="text-sm text-[#57685E] dark:text-slate-400">
            Confirm absence alerts in one tap so teachers and coaching staff stay informed.
          </p>
        </div>

        {parents.length > 1 && (
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#57685E] dark:text-slate-400">
              Viewing as:
            </label>
            <select
              value={currentParent?.id || ''}
              onChange={(e) => setActiveParentId(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium text-[#202B25] dark:text-white"
            >
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Push Notification & Channel Status Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#26734D]/10 text-[#26734D] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-bold text-[#202B25] dark:text-white">
              Instant Attendance Channels
            </p>
            <p className="text-xs text-[#57685E] dark:text-slate-400">
              In-App Notifications: <strong className="text-emerald-700 dark:text-emerald-400">Active</strong> ·
              Browser Push:{' '}
              <strong className="text-[#202B25] dark:text-slate-200">
                {pushPermission === 'granted'
                  ? 'Enabled'
                  : pushPermission === 'unsupported'
                    ? 'In-App Only'
                    : 'Tap to Enable'}
              </strong>{' '}
              · WhatsApp Preference:{' '}
              <strong className="text-[#202B25] dark:text-slate-200">
                {currentParent?.whatsappOptIn === false ? 'Opted Out' : 'Opted In'}
              </strong>
            </p>
          </div>
        </div>
        {pushPermission !== 'granted' && pushPermission !== 'unsupported' && (
          <button
            type="button"
            onClick={handleRequestPushPermission}
            className="px-3.5 py-2 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-xs font-semibold transition-colors shrink-0"
          >
            Enable Push Alerts
          </button>
        )}
      </div>

      <div className="space-y-4">
        {myNotifications.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-10 text-center text-sm text-[#57685E] dark:text-slate-400">
            No notifications yet.
          </div>
        ) : (
          myNotifications.map((n) => {
            const isAbsenceAlert =
              n.category === 'attendance' &&
              (n.needsReply ||
                n.message.includes('marked as Absent') ||
                Boolean(n.replyText));

            return (
              <div
                key={n.id}
                className={`bg-white dark:bg-slate-900 rounded-xl border p-5 transition-colors ${
                  !n.read
                    ? 'border-[#26734D] dark:border-emerald-700'
                    : 'border-[#E2E8E4] dark:border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#26734D]/10 text-[#26734D] dark:text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Bell className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-[#202B25] dark:text-white">
                          {n.title}
                        </h3>
                        {!n.read && (
                          <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#26734D]/10 text-[#26734D] dark:text-emerald-400">
                            New
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                        {n.studentName && <span>Student: <strong className="text-[#202B25] dark:text-slate-200">{n.studentName}</strong></span>}
                        {n.batchName && <span>· Batch: {n.batchName}</span>}
                        {n.sentAtLabel && <span>· Sent at {n.sentAtLabel}</span>}
                      </p>
                    </div>
                  </div>

                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#26734D] dark:text-emerald-400 hover:underline"
                    >
                      <Check className="w-3.5 h-3.5" />
                      Mark read
                    </button>
                  )}
                </div>

                {/* Formatted Notification Body */}
                <div className="mt-3.5 p-4 rounded-xl bg-[#F7F8F6] dark:bg-slate-950 border border-[#E2E8E4] dark:border-slate-800">
                  <p className="text-sm sm:text-base text-[#202B25] dark:text-slate-200 whitespace-pre-line leading-relaxed">
                    {n.message}
                  </p>
                </div>

                {/* Parent Reply Status or Structured 3-Option Confirmation Buttons */}
                {n.replyText ? (
                  <div className="mt-4 space-y-2.5">
                    <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-800 dark:text-emerald-300">
                          <CheckCircle2 className="w-4 h-4" />
                          Your Confirmation Sent
                        </span>
                        {n.repliedAt && (
                          <span className="inline-flex items-center gap-1 text-xs sm:text-sm text-emerald-700 dark:text-emerald-400">
                            <Clock className="w-4 h-4" />
                            Responded at {n.repliedAt}
                          </span>
                        )}
                      </div>
                      <p className="text-base font-bold text-[#202B25] dark:text-white mt-1.5">
                        “{n.replyText}”
                      </p>
                    </div>

                    {/* Teacher Arrival Verification Notice when Parent Reported Arrival */}
                    {n.arrivalVerificationStatus === 'pending_teacher_confirmation' && (
                      <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5">
                        <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                        <div className="text-xs sm:text-sm text-amber-900 dark:text-amber-200">
                          <p className="font-bold">
                            Waiting for Teacher Confirmation in Class
                          </p>
                          <p className="mt-1 leading-relaxed">
                            Your report that {n.studentName || 'your child'} has reached coaching has been sent to the teacher. For student safety, the attendance record will change only after the teacher confirms arrival in class.
                          </p>
                        </div>
                      </div>
                    )}

                    {n.arrivalVerificationStatus === 'confirmed_present' && (
                      <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                        <UserCheck className="w-4 h-4 shrink-0" />
                        Teacher confirmed {n.studentName || 'your child'} reached class and updated the attendance record.
                      </div>
                    )}

                    {n.arrivalVerificationStatus === 'kept_absent' && (
                      <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-800 dark:text-rose-300">
                        <ShieldAlert className="w-4 h-4 shrink-0" />
                        Teacher checked the classroom and confirmed {n.studentName || 'your child'} is not present. Coaching staff will contact you shortly.
                      </div>
                    )}
                  </div>
                ) : (
                  (n.needsReply || isAbsenceAlert) && (
                    <div className="mt-4 pt-4 border-t border-[#E2E8E4] dark:border-slate-800 space-y-3">
                      <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[#57685E] dark:text-slate-400 flex items-center gap-1.5">
                        <MessageSquare className="w-4 h-4 text-[#26734D] dark:text-emerald-400" />
                        Tap one option below to confirm immediately:
                      </p>

                      {/* 3 Required Structured Parent Reply Options */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {PARENT_STRUCTURED_REPLY_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={submittingId === n.id}
                            onClick={() => handleStructuredReply(n.id, opt.label, opt.key)}
                            className={`px-4 py-3.5 rounded-xl border text-left transition-all min-h-[56px] ${
                              opt.requiresTeacherVerification
                                ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 hover:bg-amber-100/80 dark:bg-amber-950/20 dark:hover:bg-amber-950/40 text-amber-950 dark:text-amber-200'
                                : 'border-[#26734D]/30 dark:border-emerald-800 bg-[#26734D]/5 hover:bg-[#26734D]/15 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 text-[#202B25] dark:text-white'
                            }`}
                          >
                            <span className="block text-sm sm:text-base font-bold">
                              [{opt.buttonText}]
                            </span>
                            <span className="block text-xs text-[#57685E] dark:text-slate-400 mt-0.5">
                              {opt.requiresTeacherVerification
                                ? 'Requests teacher verification in class'
                                : 'Notifies teacher & records your response'}
                            </span>
                          </button>
                        ))}
                      </div>

                      {/* Optional Custom Note */}
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input
                          type="text"
                          value={replyDrafts[n.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [n.id]: e.target.value }))
                          }
                          placeholder="Or write a custom reply for the teacher..."
                          className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E2E8E4] dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 text-sm text-[#202B25] dark:text-white focus:outline-none focus:border-[#26734D] min-h-[46px]"
                        />
                        <button
                          type="button"
                          disabled={submittingId === n.id}
                          onClick={() => handleCustomReply(n.id)}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#26734D] hover:bg-[#1F5E3F] text-white text-sm font-semibold transition-colors min-h-[46px]"
                        >
                          <Send className="w-4 h-4" />
                          Send Reply
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
