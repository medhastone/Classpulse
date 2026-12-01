'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Smartphone,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { Modal } from '@/components/ui/Modal';
import { buildWhatsAppClickToChatUrl } from '@/lib/notification-engine';
import type { NotificationCategory, NotificationItem } from '@/lib/types';

export function OwnerNotificationsView() {
  const {
    institute,
    notifications,
    parents,
    students,
    unmarkedBatchSummaries,
    runScheduledAutomationCheck,
    verifyParentReportedArrival,
    sendNotification,
    deleteNotification,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [parentId, setParentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('announcement');
  const [needsReply, setNeedsReply] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [checkingSchedule, setCheckingSchedule] = useState(false);

  const pendingArrivalVerifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.recipientRole === 'parent' &&
          n.arrivalVerificationStatus === 'pending_teacher_confirmation'
      ),
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    return notifications
      .filter((n) => {
        if (filterStatus === 'all') return true;
        if (filterStatus === 'parent_only') return n.recipientRole === 'parent';
        if (filterStatus === 'teacher_reminders') return n.recipientRole === 'teacher';
        if (filterStatus === 'awaiting_reply')
          return n.recipientRole === 'parent' && n.needsReply && !n.replyText;
        if (filterStatus === 'replied') return Boolean(n.replyText);
        if (filterStatus === 'verification_needed')
          return n.arrivalVerificationStatus === 'pending_teacher_confirmation';
        return true;
      })
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [notifications, filterStatus]);

  const handleRunScheduledCheck = async () => {
    setCheckingSchedule(true);
    await runScheduledAutomationCheck({ silent: false });
    setCheckingSchedule(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSubmitting(true);
    const selectedParent = parents.find((p) => p.id === parentId);
    const ok = await sendNotification({
      recipientRole: 'parent',
      recipientName: selectedParent?.fullName || 'All Parents',
      parentId: selectedParent?.id || '',
      studentName,
      title,
      message,
      category,
      needsReply,
    });
    setSubmitting(false);
    if (ok) {
      setTitle('');
      setMessage('');
      setStudentName('');
      setParentId('');
      setModalOpen(false);
    }
  };

  const renderWhatsAppBadge = (n: NotificationItem) => {
    const status = n.whatsappStatus || 'sent';
    if (status === 'opted_out') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-semibold">
          WhatsApp: Parent Opted Out
        </span>
      );
    }
    if (status === 'not_requested') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[11px] font-medium">
          WhatsApp: Internal Staff Alert
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold">
        WhatsApp (Free Direct): Auto-Ready / Sent
      </span>
    );
  };

  const renderFollowUpBadge = (n: NotificationItem) => {
    const st = n.followUpStatus || (n.replyText ? 'parent_replied' : n.needsReply ? 'awaiting_reply' : 'not_required');
    if (st === 'verification_requested') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300 text-xs font-bold">
          <ShieldAlert className="w-3.5 h-3.5" />
          Arrival Confirmation Requested
        </span>
      );
    }
    if (st === 'verified_by_staff') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-bold">
          <UserCheck className="w-3.5 h-3.5" />
          Verified by Teacher/Staff
        </span>
      );
    }
    if (st === 'parent_replied') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Parent Responded
        </span>
      );
    }
    if (st === 'followup_created') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-xs font-bold">
          <AlertTriangle className="w-3.5 h-3.5" />
          Staff Follow-up Created
        </span>
      );
    }
    if (st === 'reminder_sent') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 text-xs font-semibold">
          <Clock className="w-3.5 h-3.5" />
          Reply Reminder Sent
        </span>
      );
    }
    if (st === 'awaiting_reply') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 text-xs font-semibold border border-amber-200 dark:border-amber-800/50">
          <Clock className="w-3.5 h-3.5" />
          Waiting for Parent Reply
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-medium">
        No Follow-up Required
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#26734D] dark:text-emerald-400">
            Automated Attendance Alerts & Parent Communication
          </p>
          <h1 className="text-2xl font-bold text-[#202B25] dark:text-white mt-0.5">
            Notification History & Channel Status
          </h1>
          <p className="text-sm text-[#57685E] dark:text-slate-400">
            Track every parent notification, delivery channel status, structured parent reply, and staff follow-up.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRunScheduledCheck}
            disabled={checkingSchedule}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#F7F8F6] dark:hover:bg-slate-800 text-xs font-semibold text-[#202B25] dark:text-white transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#26734D] dark:text-emerald-400 ${checkingSchedule ? 'animate-spin' : ''}`} />
            Run Scheduled Check ({institute?.confirmationWindowMinutes ?? 10}m / {institute?.parentReplyTimeoutMinutes ?? 30}m)
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Send Announcement
          </button>
        </div>
      </div>

      {/* Multi-Channel Architecture Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#202B25] dark:text-white">1. In-App Alerts</span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
              Active
            </span>
          </div>
          <p className="text-xs text-[#57685E] dark:text-slate-400 mt-1.5">
            Instant delivery with 1-tap structured reply options for parents.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#202B25] dark:text-white flex items-center gap-1">
              <Smartphone className="w-3.5 h-3.5 text-[#26734D]" />
              2. Push Notifications
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
              {institute?.enablePushNotifications === false ? 'Paused' : 'Active'}
            </span>
          </div>
          <p className="text-xs text-[#57685E] dark:text-slate-400 mt-1.5">
            Browser & PWA push alerts when attendance is marked.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#202B25] dark:text-white flex items-center gap-1">
              <MessageCircle className="w-3.5 h-3.5 text-[#26734D]" />
              3. Free WhatsApp Direct
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300">
              100% Free Tier
            </span>
          </div>
          <p className="text-xs text-[#57685E] dark:text-slate-400 mt-1.5">
            Auto-launches pre-filled WhatsApp messages when attendance is saved. Zero paid API needed.
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#202B25] dark:text-white flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-[#57685E]" />
              4. Email Channel
            </span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              Future Channel
            </span>
          </div>
          <p className="text-xs text-[#57685E] dark:text-slate-400 mt-1.5">
            Ready in notification schema for optional monthly digest emails.
          </p>
        </div>
      </div>

      {/* Pending Teacher/Staff Arrival Verifications Banner */}
      {pendingArrivalVerifications.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-300 dark:border-amber-800/70 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                Parent Reported Student Reached Coaching — Confirmation Required ({pendingArrivalVerifications.length})
              </h2>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                ClassPulse never changes teacher-marked attendance automatically when a parent replies. Please verify in the classroom before updating the attendance record.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {pendingArrivalVerifications.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-lg border border-amber-200 dark:border-amber-800/60 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#202B25] dark:text-white">
                    {item.studentName} <span className="text-xs font-normal text-[#57685E]">({item.batchName || 'Batch'})</span>
                  </p>
                  <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5">
                    Parent <strong>{item.recipientName}</strong> replied: “{item.replyText}” at {item.repliedAt || 'just now'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      verifyParentReportedArrival({
                        notificationId: item.id,
                        attendanceRecordId: item.attendanceRecordId,
                        decision: 'confirm_present',
                        verifiedByName: institute?.ownerName || 'Coaching Owner',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-xs font-semibold"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    Confirm Present
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      verifyParentReportedArrival({
                        notificationId: item.id,
                        attendanceRecordId: item.attendanceRecordId,
                        decision: 'confirm_late',
                        verifiedByName: institute?.ownerName || 'Coaching Owner',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    Confirm Late
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      verifyParentReportedArrival({
                        notificationId: item.id,
                        attendanceRecordId: item.attendanceRecordId,
                        decision: 'keep_absent',
                        verifiedByName: institute?.ownerName || 'Coaching Owner',
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 text-xs font-semibold"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Keep Absent & Open Follow-up
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* "Attendance Not Marked" Students List (Past Confirmation Window) */}
      {unmarkedBatchSummaries.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E8E4] dark:border-slate-800">
            <div>
              <h2 className="text-sm font-bold text-[#202B25] dark:text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                Attendance Not Marked List ({unmarkedBatchSummaries.reduce((acc, b) => acc + b.unmarkedStudents.length, 0)} students)
              </h2>
              <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5">
                Students remaining unmarked after the {institute?.confirmationWindowMinutes ?? 10}-minute attendance confirmation period.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3.5">
            {unmarkedBatchSummaries.map((b) => (
              <div
                key={b.batchId}
                className="p-3.5 rounded-lg bg-[#F7F8F6] dark:bg-slate-950 border border-[#E2E8E4] dark:border-slate-800"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#202B25] dark:text-white">
                    {b.batchName} ({b.startTime})
                  </p>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                    {b.markedCount}/{b.totalActiveStudents} Marked
                  </span>
                </div>
                <p className="text-[11px] text-[#57685E] dark:text-slate-400 mt-0.5">
                  Teacher: {b.teacherName}
                </p>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {b.unmarkedStudents.map((stu) => (
                    <span
                      key={stu.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#E2E8E4] dark:border-slate-800 text-[11px] font-medium text-[#202B25] dark:text-slate-200"
                    >
                      {stu.fullName} ({stu.rollNumber})
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'all', label: `All Logs (${notifications.length})` },
          {
            id: 'parent_only',
            label: `Parent Notifications (${notifications.filter((n) => n.recipientRole === 'parent').length})`,
          },
          {
            id: 'awaiting_reply',
            label: `Awaiting Parent Reply (${notifications.filter((n) => n.recipientRole === 'parent' && n.needsReply && !n.replyText).length})`,
          },
          {
            id: 'replied',
            label: `Parent Replied (${notifications.filter((n) => Boolean(n.replyText)).length})`,
          },
          {
            id: 'verification_needed',
            label: `Arrival Verification (${pendingArrivalVerifications.length})`,
          },
          {
            id: 'teacher_reminders',
            label: `Teacher Reminders (${notifications.filter((n) => n.recipientRole === 'teacher').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterStatus(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
              filterStatus === tab.id
                ? 'bg-[#26734D] text-white'
                : 'bg-white dark:bg-slate-900 border border-[#E2E8E4] dark:border-slate-800 text-[#57685E] dark:text-slate-400 hover:text-[#202B25]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Complete Notification History List */}
      <div className="space-y-4">
        {filteredNotifications.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-10 text-center text-sm text-[#57685E] dark:text-slate-400">
            No notification logs match this filter.
          </div>
        ) : (
          filteredNotifications.map((n) => {
            const parentRec = parents.find((p) => p.id === n.parentId);
            const studentRec = students.find(
              (s) => s.id === n.studentId || s.fullName === n.studentName
            );
            const phone = n.parentPhone || parentRec?.phone || studentRec?.parentPhone || '';
            const waOptIn = parentRec ? parentRec.whatsappOptIn !== false : n.whatsappStatus !== 'opted_out';
            const waClickToChatUrl = buildWhatsAppClickToChatUrl(phone, n.message);

            return (
              <div
                key={n.id}
                className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-5 space-y-4"
              >
                {/* Top Metadata Row: Student, Parent, Time Sent, Follow-up Status */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-[#E2E8E4] dark:border-slate-800">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-[#26734D]/10 text-[#26734D] dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#202B25] dark:text-white">
                          {n.title}
                        </span>
                        <span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-[#F7F8F6] dark:bg-slate-800 text-[#57685E] dark:text-slate-300">
                          {n.recipientRole === 'teacher' ? 'Teacher Alert' : n.category}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57685E] dark:text-slate-400 mt-1">
                        <span>
                          Student:{' '}
                          <strong className="text-[#202B25] dark:text-slate-200">
                            {n.studentName || 'All Students'}
                          </strong>
                        </span>
                        <span>
                          {n.recipientRole === 'teacher' ? 'Teacher:' : 'Parent:'}{' '}
                          <strong className="text-[#202B25] dark:text-slate-200">
                            {n.recipientName}
                          </strong>
                          {phone ? ` (${phone})` : ''}
                        </span>
                        <span>
                          Time sent:{' '}
                          <strong className="text-[#202B25] dark:text-slate-200">
                            {n.sentAtLabel || 'Today'}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {renderFollowUpBadge(n)}
                    <button
                      type="button"
                      onClick={() => deleteNotification(n.id)}
                      className="p-1.5 text-[#57685E] hover:text-rose-600 transition-colors"
                      title="Delete notification log"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Message Content */}
                <div className="p-3.5 rounded-xl bg-[#F7F8F6] dark:bg-slate-950 border border-[#E2E8E4] dark:border-slate-800">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#57685E] dark:text-slate-400 mb-1">
                    Message Sent
                  </p>
                  <p className="text-sm text-[#202B25] dark:text-slate-200 whitespace-pre-line leading-relaxed">
                    {n.message}
                  </p>
                </div>

                {/* Delivery Status Row + WhatsApp Click-to-Chat Fallback */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-[#57685E] dark:text-slate-400">
                      Delivery Status:
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold">
                      In-App: {n.inAppStatus === 'pending' ? 'Pending' : 'Delivered'}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] font-semibold">
                      Push: {n.pushStatus === 'disabled' ? 'Disabled' : 'Delivered'}
                    </span>
                    {renderWhatsAppBadge(n)}
                    {n.templateName && (
                      <span className="text-[11px] text-[#57685E] dark:text-slate-400 font-mono">
                        Template: {n.templateName}
                      </span>
                    )}
                  </div>

                  {n.recipientRole === 'parent' && (
                    <div className="flex items-center gap-2">
                      {waOptIn ? (
                        <a
                          href={waClickToChatUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-xs font-semibold transition-colors"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Send Free WhatsApp Now
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#57685E] dark:text-slate-400 italic">
                          Parent opted out of WhatsApp
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Parent Reply & Teacher Verification Controls */}
                {n.recipientRole === 'parent' && (
                  <div className="pt-3 border-t border-[#E2E8E4] dark:border-slate-800">
                    {n.replyText ? (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/40">
                        <div className="flex items-start gap-2">
                          <MessageSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs font-bold text-emerald-900 dark:text-emerald-300">
                              Parent Reply: “{n.replyText}”
                            </p>
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5">
                              Responded at {n.repliedAt || 'today'}
                              {n.reminderSentAt ? ` · Reminder was sent at ${n.reminderSentAt}` : ''}
                            </p>
                          </div>
                        </div>

                        {n.arrivalVerificationStatus === 'pending_teacher_confirmation' && (
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                verifyParentReportedArrival({
                                  notificationId: n.id,
                                  attendanceRecordId: n.attendanceRecordId,
                                  decision: 'confirm_present',
                                  verifiedByName: institute?.ownerName || 'Coaching Owner',
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-xs font-semibold"
                            >
                              Confirm Present
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                verifyParentReportedArrival({
                                  notificationId: n.id,
                                  attendanceRecordId: n.attendanceRecordId,
                                  decision: 'keep_absent',
                                  verifiedByName: institute?.ownerName || 'Coaching Owner',
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg border border-rose-300 text-rose-700 dark:text-rose-300 text-xs font-semibold"
                            >
                              Keep Absent
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between text-xs text-[#57685E] dark:text-slate-400">
                        <span>
                          Parent Reply: <strong>No response received yet</strong>
                          {n.reminderSentAt ? ` (Reminder sent at ${n.reminderSentAt})` : ''}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Send Announcement Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Send Parent Notification"
        subtitle="Send an instant attendance update, fee notice, or test timing announcement."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Recipient Parent
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              >
                <option value="">All Parents (Broadcast)</option>
                {parents.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.fullName} ({p.phone})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Student Name (Optional)
              </label>
              <select
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              >
                <option value="">All / General</option>
                {students.map((s) => (
                  <option key={s.id} value={s.fullName}>
                    {s.fullName} ({s.batchName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as NotificationCategory)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
              >
                <option value="announcement">Announcement</option>
                <option value="attendance">Attendance Alert</option>
                <option value="followup">Parent Follow-up</option>
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={needsReply}
                  onChange={(e) => setNeedsReply(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#26734D]"
                />
                <span className="text-sm font-medium text-[#202B25] dark:text-white">
                  Request quick reply from parent
                </span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Subject / Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Sunday Revision Test Timings"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Message *
            </label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a clear, simple message for parents..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-[#E2E8E4] dark:border-slate-800">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-[#E2E8E4] dark:border-slate-700 text-sm font-medium text-[#202B25] dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-sm font-semibold"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
