'use client';

import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  MessageSquare,
  Send,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { StatusText } from '@/components/ui/StatusText';
import { PARENT_STRUCTURED_REPLY_OPTIONS } from '@/lib/notification-engine';
import type { ParentReplyOptionKey } from '@/lib/types';
import { formatReadableDate, getTodayISO } from '@/lib/validation';

export function ParentTodayView() {
  const {
    parents,
    students,
    batches,
    attendance,
    activeParentId,
    setActiveParentId,
    replyToAttendance,
  } = useApp();

  const today = getTodayISO();
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [submittingId, setSubmittingId] = useState<string | null>(null);

  const currentParent = useMemo(
    () => parents.find((p) => p.id === activeParentId) || parents[0] || null,
    [parents, activeParentId]
  );

  const myChildren = useMemo(() => {
    if (!currentParent) return [];
    return students.filter((s) => s.parentId === currentParent.id);
  }, [students, currentParent]);

  const handleQuickReply = async (
    recordId: string,
    replyText: string,
    optionKey: ParentReplyOptionKey
  ) => {
    setSubmittingId(recordId);
    await replyToAttendance(recordId, replyText, optionKey);
    setSubmittingId(null);
  };

  const handleSendCustomReply = async (recordId: string) => {
    const text = (replyDrafts[recordId] || '').trim();
    if (!text) return;
    setSubmittingId(recordId);
    const ok = await replyToAttendance(recordId, text, 'custom');
    setSubmittingId(null);
    if (ok) {
      setReplyDrafts((prev) => ({ ...prev, [recordId]: '' }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#26734D] dark:text-emerald-400">
            Parent Area · {formatReadableDate(today)}
          </p>
          <h1 className="text-2xl font-bold text-[#202B25] dark:text-white mt-0.5">
            Today&apos;s Attendance
          </h1>
          <p className="text-sm text-[#57685E] dark:text-slate-400">
            Live attendance status and one-tap confirmations for your children.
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

      <div className="space-y-4">
        {myChildren.map((child) => {
          const rec = attendance.find(
            (a) => a.studentId === child.id && a.date === today
          );
          const batch = batches.find((b) => b.id === child.batchId);
          const status = rec ? rec.status : 'unmarked';

          return (
            <div
              key={child.id}
              className="bg-white dark:bg-slate-900 rounded-xl border border-[#E2E8E4] dark:border-slate-800 p-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-lg font-bold text-[#202B25] dark:text-white">
                      {child.fullName}
                    </h2>
                    <span className="text-xs text-[#57685E] dark:text-slate-400">
                      ({child.rollNumber})
                    </span>
                  </div>
                  <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5">
                    {child.batchName} · Class starts at {batch?.startTime || '4:00 PM'} ({batch?.room || 'Room'})
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <StatusText status={status} />
                    <p className="text-xs text-[#57685E] dark:text-slate-400 mt-0.5 flex items-center justify-end gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {rec
                        ? rec.status === 'absent'
                          ? `Marked absent at ${rec.markedAtTime || batch?.startTime || 'class start'} by ${rec.markedByName}`
                          : `Arrived ${rec.arrivalTime} · Marked by ${rec.markedByName}`
                        : 'Attendance not yet marked by teacher'}
                    </p>
                  </div>
                </div>
              </div>

              {rec?.note && (
                <div className="mt-3 p-3 rounded-lg bg-[#F7F8F6] dark:bg-slate-950 border border-[#E2E8E4] dark:border-slate-800 text-xs text-[#202B25] dark:text-slate-300">
                  <strong>Teacher note:</strong> {rec.note}
                </div>
              )}

              {rec && (
                <div className="mt-4 pt-4 border-t border-[#E2E8E4] dark:border-slate-800">
                  {rec.parentReply ? (
                    <div className="space-y-2.5">
                      <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="w-4 h-4" />
                            Your Reply to Coaching
                          </span>
                          {rec.parentReplyTime && (
                            <span className="text-xs text-emerald-700 dark:text-emerald-400">
                              Sent at {rec.parentReplyTime}
                            </span>
                          )}
                        </div>
                        <p className="text-sm font-semibold text-[#202B25] dark:text-white mt-1">
                          “{rec.parentReply}”
                        </p>
                      </div>

                      {rec.arrivalVerificationStatus === 'pending_teacher_confirmation' && (
                        <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 flex items-start gap-2.5">
                          <ShieldAlert className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                          <div className="text-xs text-amber-900 dark:text-amber-200">
                            <p className="font-bold">
                              Teacher Confirmation Requested
                            </p>
                            <p className="mt-0.5">
                              Attendance is not changed automatically when a parent reports arrival. The teacher has been notified to confirm {child.fullName} in class.
                            </p>
                          </div>
                        </div>
                      )}

                      {rec.arrivalVerificationStatus === 'confirmed_present' && (
                        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                          <UserCheck className="w-4 h-4 shrink-0" />
                          Teacher verified {child.fullName}&apos;s arrival in class and updated the attendance record.
                        </div>
                      )}

                      {rec.arrivalVerificationStatus === 'kept_absent' && (
                        <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 flex items-center gap-2 text-xs font-semibold text-rose-800 dark:text-rose-300">
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          Teacher checked the classroom and confirmed {child.fullName} has not arrived. Staff follow-up is active.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <p className="text-xs font-bold uppercase tracking-wider text-[#57685E] dark:text-slate-400 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-[#26734D] dark:text-emerald-400" />
                        {rec.status === 'absent'
                          ? 'Please confirm your child’s attendance status:'
                          : 'Send a quick reply to the teacher:'}
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {PARENT_STRUCTURED_REPLY_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            disabled={submittingId === rec.id}
                            onClick={() => handleQuickReply(rec.id, opt.label, opt.key)}
                            className={`px-3.5 py-2.5 rounded-xl border text-left transition-colors ${
                              opt.requiresTeacherVerification
                                ? 'border-amber-300 dark:border-amber-800 bg-amber-50/70 hover:bg-amber-100/80 dark:bg-amber-950/20 text-amber-950 dark:text-amber-200'
                                : 'border-[#26734D]/30 dark:border-emerald-800 bg-[#26734D]/5 hover:bg-[#26734D]/15 text-[#202B25] dark:text-white'
                            }`}
                          >
                            <span className="block text-xs font-bold">
                              [{opt.buttonText}]
                            </span>
                            <span className="block text-[11px] text-[#57685E] dark:text-slate-400 mt-0.5">
                              {opt.requiresTeacherVerification
                                ? 'Requests teacher verification'
                                : 'Sends instant confirmation'}
                            </span>
                          </button>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={replyDrafts[rec.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [rec.id]: e.target.value }))
                          }
                          placeholder="Or type a message to the teacher..."
                          className="flex-1 px-3 py-2 rounded-lg border border-[#E2E8E4] dark:border-slate-800 bg-[#F7F8F6] dark:bg-slate-950 text-xs text-[#202B25] dark:text-white focus:outline-none focus:border-[#26734D]"
                        />
                        <button
                          type="button"
                          disabled={submittingId === rec.id}
                          onClick={() => handleSendCustomReply(rec.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-[#26734D] hover:bg-[#1F5E3F] text-white text-xs font-semibold"
                        >
                          <Send className="w-3.5 h-3.5" />
                          Send
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
