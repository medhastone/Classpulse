'use client';

import React, { useMemo, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Phone,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldAlert,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { StatusText } from '@/components/ui/StatusText';
import { Modal } from '@/components/ui/Modal';
import { buildWhatsAppClickToChatUrl } from '@/lib/notification-engine';
import type { FollowUpTask } from '@/lib/types';
import { getTodayISO } from '@/lib/validation';

export function TeacherFollowUpsView() {
  const {
    institute,
    teachers,
    batches,
    students,
    notifications,
    activeTeacherId,
    setActiveTeacherId,
    followups,
    unmarkedBatchSummaries,
    runScheduledAutomationCheck,
    verifyParentReportedArrival,
    saveFollowUp,
  } = useApp();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FollowUpTask | null>(null);
  const [studentId, setStudentId] = useState('');
  const [reason, setReason] = useState('');
  const [outcomeNote, setOutcomeNote] = useState('');
  const [status, setStatus] = useState<'open' | 'contacted' | 'resolved'>('open');
  const [submitting, setSubmitting] = useState(false);
  const [checkingSchedule, setCheckingSchedule] = useState(false);

  const currentTeacher = useMemo(
    () => teachers.find((t) => t.id === activeTeacherId) || teachers[0] || null,
    [teachers, activeTeacherId]
  );

  const myBatchIds = useMemo(() => {
    if (!currentTeacher) return new Set<string>();
    return new Set(batches.filter((b) => b.teacherId === currentTeacher.id).map((b) => b.id));
  }, [batches, currentTeacher]);

  const myBatchNames = useMemo(() => {
    if (!currentTeacher) return new Set<string>();
    return new Set(batches.filter((b) => b.teacherId === currentTeacher.id).map((b) => b.name));
  }, [batches, currentTeacher]);

  const myStudents = useMemo(
    () => students.filter((s) => myBatchIds.has(s.batchId)),
    [students, myBatchIds]
  );

  // Unmarked students in teacher's batches past confirmation period
  const myUnmarkedBatches = useMemo(
    () =>
      unmarkedBatchSummaries.filter(
        (b) => !currentTeacher || b.teacherId === currentTeacher.id
      ),
    [unmarkedBatchSummaries, currentTeacher]
  );

  // Parent arrival reports waiting for teacher confirmation
  const myPendingArrivalVerifications = useMemo(
    () =>
      notifications.filter(
        (n) =>
          n.recipientRole === 'parent' &&
          n.arrivalVerificationStatus === 'pending_teacher_confirmation' &&
          (!currentTeacher ||
            (n.batchId && myBatchIds.has(n.batchId)) ||
            (n.batchName && myBatchNames.has(n.batchName)) ||
            myStudents.some((s) => s.fullName === n.studentName))
      ),
    [notifications, currentTeacher, myBatchIds, myBatchNames, myStudents]
  );

  // Teacher notifications & parent replies
  const myTeacherAlerts = useMemo(
    () =>
      notifications
        .filter(
          (n) =>
            n.recipientRole === 'teacher' &&
            (!currentTeacher ||
              !n.batchId ||
              myBatchIds.has(n.batchId) ||
              myStudents.some((s) => s.fullName === n.studentName))
        )
        .slice(0, 6),
    [notifications, currentTeacher, myBatchIds, myStudents]
  );

  const myFollowups = useMemo(() => {
    return followups.filter(
      (f) =>
        (currentTeacher && f.teacherId === currentTeacher.id) ||
        myBatchNames.has(f.batchName)
    );
  }, [followups, currentTeacher, myBatchNames]);

  const handleRunCheck = async () => {
    setCheckingSchedule(true);
    await runScheduledAutomationCheck({ silent: false });
    setCheckingSchedule(false);
  };

  const openAdd = () => {
    setEditing(null);
    setStudentId(myStudents[0]?.id || '');
    setReason('');
    setOutcomeNote('');
    setStatus('open');
    setModalOpen(true);
  };

  const openUpdate = (task: FollowUpTask) => {
    setEditing(task);
    setStudentId(task.studentId);
    setReason(task.reason);
    setOutcomeNote(task.outcomeNote);
    setStatus(task.status);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !reason.trim()) return;
    setSubmitting(true);
    const ok = await saveFollowUp({
      id: editing?.id,
      studentId,
      teacherId: currentTeacher?.id,
      reason,
      status,
      outcomeNote,
      dueDate: editing?.dueDate || getTodayISO(),
    });
    setSubmitting(false);
    if (ok) setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#26734D] dark:text-emerald-400">
            Teacher Area · Parent Communication & Verification
          </p>
          <h1 className="text-2xl font-bold text-[#202B25] dark:text-white mt-0.5">
            Parent Follow-ups & Arrival Confirmations
          </h1>
          <p className="text-sm text-[#57685E] dark:text-slate-400">
            Verify parent-reported student arrivals, complete unmarked attendance, and log parent calls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {teachers.length > 1 && (
            <select
              value={currentTeacher?.id || ''}
              onChange={(e) => setActiveTeacherId(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium text-[#202B25] dark:text-white"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.fullName}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleRunCheck}
            disabled={checkingSchedule}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-[#202B25] dark:text-white"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#26734D] ${checkingSchedule ? 'animate-spin' : ''}`} />
            Check Reminders
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-sm font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add Follow-up
          </button>
        </div>
      </div>

      {/* 1. Parent-Reported Arrival Confirmations (Never auto-changes attendance without teacher confirmation) */}
      {myPendingArrivalVerifications.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/30 rounded-xl border border-amber-300 dark:border-amber-800/70 p-5 space-y-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                Parent Reported Child Reached Coaching — Please Confirm in Class ({myPendingArrivalVerifications.length})
              </h2>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                Attendance remains marked Absent until you verify whether the student has reached the classroom.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {myPendingArrivalVerifications.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 rounded-lg border border-amber-200 dark:border-amber-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#202B25] dark:text-white">
                    {item.studentName}{' '}
                    <span className="text-xs font-normal text-[#57685E]">
                      ({item.batchName})
                    </span>
                  </p>
                  <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5">
                    Parent <strong>{item.recipientName}</strong> replied: “{item.replyText}” at {item.repliedAt || 'today'}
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
                        verifiedByName: currentTeacher?.fullName || 'Teacher',
                        verifiedById: currentTeacher?.id,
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
                        verifiedByName: currentTeacher?.fullName || 'Teacher',
                        verifiedById: currentTeacher?.id,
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
                        verifiedByName: currentTeacher?.fullName || 'Teacher',
                        verifiedById: currentTeacher?.id,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300 text-xs font-semibold"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Not in Class (Keep Absent)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 2. "Attendance Not Marked" Reminder List for Assigned Batches */}
      {myUnmarkedBatches.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-5">
          <h2 className="text-sm font-bold text-[#202B25] dark:text-white flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-600" />
            Incomplete Attendance — Students Not Yet Marked ({myUnmarkedBatches.reduce((acc, b) => acc + b.unmarkedStudents.length, 0)})
          </h2>
          <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5">
            These students remain unmarked after the {institute?.confirmationWindowMinutes ?? 10}-minute confirmation period.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
            {myUnmarkedBatches.map((b) => (
              <div
                key={b.batchId}
                className="p-3.5 rounded-lg bg-[#F7F8F6] dark:bg-slate-950 border border-[#E2E8E4] dark:border-slate-800"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#202B25] dark:text-white">
                    {b.batchName} ({b.startTime})
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300">
                    {b.markedCount}/{b.totalActiveStudents} Marked
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {b.unmarkedStudents.map((stu) => (
                    <span
                      key={stu.id}
                      className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#E2E8E4] dark:border-slate-800 text-[11px] font-medium text-[#202B25] dark:text-slate-200"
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

      {/* 3. Recent Parent Reply & Teacher Notifications */}
      {myTeacherAlerts.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-5 space-y-3">
          <h2 className="text-sm font-bold text-[#202B25] dark:text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-[#26734D]" />
            Recent Parent Replies & Attendance Reminders
          </h2>
          <div className="space-y-2">
            {myTeacherAlerts.map((alert) => (
              <div
                key={alert.id}
                className="p-3 rounded-lg bg-[#F7F8F6] dark:bg-slate-950 border border-[#E2E8E4] dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="text-xs font-bold text-[#202B25] dark:text-white">
                    {alert.title}
                  </p>
                  <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5">
                    {alert.message}
                  </p>
                </div>
                <span className="text-[11px] font-medium text-[#57685E] dark:text-slate-400 shrink-0">
                  {alert.sentAtLabel || 'Today'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Staff Follow-up Tasks (When parent does not respond or needs call) */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-[#202B25] dark:text-white">
          Staff Follow-up Tasks ({myFollowups.length})
        </h2>
        {myFollowups.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-10 text-center text-sm text-[#57685E] dark:text-slate-400">
            No parent follow-ups pending for your batches.
          </div>
        ) : (
          myFollowups.map((f) => {
            const waUrl = buildWhatsAppClickToChatUrl(
              f.parentPhone,
              `Hello ${f.parentName}, reaching out from ${institute?.name || 'ClassPulse'} regarding ${f.studentName}'s attendance in ${f.batchName} today.`
            );
            return (
              <div
                key={f.id}
                className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="text-base font-bold text-[#202B25] dark:text-white">
                      {f.studentName}
                    </span>
                    <span className="text-xs text-[#57685E] dark:text-slate-400">
                      ({f.batchName})
                    </span>
                    <StatusText status={f.status} />
                  </div>
                  <p className="text-sm text-[#202B25] dark:text-slate-200">{f.reason}</p>
                  {f.outcomeNote && (
                    <p className="text-xs text-[#26734D] dark:text-emerald-400 font-medium">
                      Outcome: {f.outcomeNote}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[#57685E] dark:text-slate-400 pt-1">
                    <span>
                      Parent: <strong className="text-[#202B25] dark:text-slate-200">{f.parentName}</strong>
                    </span>
                    <a
                      href={`tel:${f.parentPhone}`}
                      className="inline-flex items-center gap-1 font-semibold text-[#26734D] dark:text-emerald-400 hover:underline"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      {f.parentPhone}
                    </a>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#26734D] dark:text-emerald-400 hover:underline"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      WhatsApp Click-to-Chat
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openUpdate(f)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2E8E4] dark:border-slate-700 text-xs font-semibold text-[#202B25] dark:text-slate-200 hover:bg-[#F7F8F6] dark:hover:bg-slate-800"
                  >
                    <PhoneCall className="w-3.5 h-3.5" />
                    Log Call Outcome
                  </button>
                  {f.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={() =>
                        saveFollowUp({
                          id: f.id,
                          studentId: f.studentId,
                          teacherId: currentTeacher?.id,
                          reason: f.reason,
                          status: 'resolved',
                          outcomeNote: f.outcomeNote || 'Spoke with parent and resolved.',
                          dueDate: f.dueDate,
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Update Parent Follow-up' : 'Create Parent Follow-up'}
        subtitle="Record parent call notes so the coaching owner stays informed."
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Student *
            </label>
            <select
              value={studentId}
              disabled={Boolean(editing)}
              onChange={(e) => setStudentId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
            >
              {myStudents.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.batchName} · {s.parentName})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Reason for Follow-up *
            </label>
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Absent without leave notice today"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'open' | 'contacted' | 'resolved')}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-white dark:bg-slate-900 text-sm text-[#202B25] dark:text-white"
            >
              <option value="open">Open (To Call)</option>
              <option value="contacted">Contacted Parent</option>
              <option value="resolved">Resolved</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#202B25] dark:text-slate-200 mb-1.5">
              Call Outcome / Parent Response
            </label>
            <textarea
              rows={3}
              value={outcomeNote}
              onChange={(e) => setOutcomeNote(e.target.value)}
              placeholder="What did the parent say during the call?"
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
              className="px-5 py-2 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-sm font-semibold"
            >
              {submitting ? 'Saving...' : 'Save Follow-up'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
