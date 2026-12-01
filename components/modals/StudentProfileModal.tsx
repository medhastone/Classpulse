'use client';

import React, { useMemo } from 'react';
import {
  ArrowRightLeft,
  Calendar,
  GraduationCap,
  KeyRound,
  Pencil,
  Phone,
  Power,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { StatusText } from '@/components/ui/StatusText';
import { useApp } from '@/context/AppContext';
import type { Student } from '@/lib/types';
import { formatReadableDate } from '@/lib/validation';

interface StudentProfileModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
  onEdit: (student: Student) => void;
  onTransfer: (student: Student) => void;
  onToggleStatus: (student: Student) => void;
}

export function StudentProfileModal({
  open,
  onClose,
  student,
  onEdit,
  onTransfer,
  onToggleStatus,
}: StudentProfileModalProps) {
  const { attendance, batches, parents, leaves } = useApp();

  const studentBatch = useMemo(
    () => (student ? batches.find((b) => b.id === student.batchId) : null),
    [student, batches]
  );

  const linkedParent = useMemo(
    () => (student ? parents.find((p) => p.id === student.parentId) : null),
    [student, parents]
  );

  const studentAttendance = useMemo(() => {
    if (!student) return [];
    return attendance
      .filter((a) => a.studentId === student.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [student, attendance]);

  const studentLeaves = useMemo(() => {
    if (!student) return [];
    return leaves.filter((l) => l.studentId === student.id);
  }, [student, leaves]);

  const summary = useMemo(() => {
    const total = studentAttendance.length;
    const present = studentAttendance.filter((a) => a.status === 'present').length;
    const late = studentAttendance.filter((a) => a.status === 'late').length;
    const absent = studentAttendance.filter((a) => a.status === 'absent').length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
    return { total, present, late, absent, rate };
  }, [studentAttendance]);

  if (!student) return null;

  const secGuardianName =
    student.secondaryGuardianName ||
    (linkedParent?.secondaryGuardianName
      ? `${linkedParent.secondaryGuardianName}${linkedParent.secondaryGuardianRelation ? ` (${linkedParent.secondaryGuardianRelation})` : ''}`
      : '');
  const secGuardianPhone =
    student.secondaryGuardianPhone || linkedParent?.secondaryGuardianPhone || '';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={student.fullName}
      subtitle={`Student ID: ${student.rollNumber} · ${student.classLevel}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Top Metadata & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs font-semibold text-[#202B25] dark:text-[#EDF3EF] bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] px-2.5 py-1 rounded-lg">
                ID: {student.rollNumber}
              </span>
              <StatusText status={student.status} />
            </div>
            <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] flex items-center gap-1.5 pt-1 tabular-nums">
              <Calendar className="h-3.5 w-3.5 text-[#26734D] dark:text-[#63C794]" />
              Admission date:{' '}
              <span className="font-medium text-[#202B25] dark:text-[#EDF3EF]">
                {student.admissionDate ? formatReadableDate(student.admissionDate) : 'June 2026'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onTransfer(student);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C] px-3 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] hover:text-[#26734D] min-h-[38px]"
            >
              <ArrowRightLeft className="h-3.5 w-3.5" />
              Transfer batch
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(student);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C] px-3 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] min-h-[38px]"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onToggleStatus(student);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] bg-white dark:bg-[#17211C] px-3 py-2 text-xs font-medium text-[#55655C] dark:text-[#9EB0A6] hover:text-[#202B25] dark:hover:text-[#EDF3EF] min-h-[38px]"
            >
              <Power className="h-3.5 w-3.5" />
              {student.status === 'active' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        </div>

        {/* Batch & Authorized Guardians Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-4 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
              <GraduationCap className="h-4 w-4 text-[#26734D] dark:text-[#63C794]" />
              <span>Enrolled class &amp; batch</span>
            </div>
            <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              {student.batchName}
            </p>
            <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
              {student.classLevel}
              {studentBatch
                ? ` · ${studentBatch.startTime} – ${studentBatch.endTime} (${studentBatch.scheduleDays.join(', ')})`
                : ''}
            </p>
            {studentBatch?.teacherName && (
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] flex items-center gap-1 pt-0.5">
                <UserCheck className="h-3.5 w-3.5 text-[#26734D] dark:text-[#63C794]" />
                Teacher: {studentBatch.teacherName}
              </p>
            )}
          </div>

          <div className="rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
                <ShieldCheck className="h-4 w-4 text-[#26734D] dark:text-[#63C794]" />
                <span>Authorized parents &amp; guardians</span>
              </div>
              {linkedParent?.inviteCode && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                  <KeyRound className="h-3 w-3 text-[#26734D]" />
                  {linkedParent.inviteCode}
                </span>
              )}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                {student.parentName}{' '}
                {linkedParent?.relation && (
                  <span className="text-xs font-normal text-[#55655C] dark:text-[#9EB0A6]">
                    ({linkedParent.relation})
                  </span>
                )}
              </p>
              <a
                href={`tel:${student.parentPhone.replace(/\s+/g, '')}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#26734D] dark:text-[#63C794] hover:underline tabular-nums"
              >
                <Phone className="h-3 w-3" />
                {student.parentPhone}
              </a>
            </div>

            {secGuardianName && (
              <div className="border-t border-[#E2E7E4] dark:border-[#25342C] pt-2">
                <p className="text-xs font-medium text-[#202B25] dark:text-[#EDF3EF]">
                  Second guardian: {secGuardianName}
                </p>
                {secGuardianPhone && (
                  <a
                    href={`tel:${secGuardianPhone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 text-xs text-[#26734D] dark:text-[#63C794] hover:underline tabular-nums"
                  >
                    <Phone className="h-3 w-3" />
                    {secGuardianPhone}
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Attendance Summary Metrics */}
        <div>
          <h4 className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF] mb-2.5">
            Attendance summary &amp; history
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3">
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Attendance rate</p>
              <p className="mt-1 text-lg font-bold text-[#202B25] dark:text-[#EDF3EF] tabular-nums">
                {summary.rate}%
              </p>
            </div>
            <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3">
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Present</p>
              <p className="mt-1 text-lg font-bold text-[#1E7A4C] dark:text-[#4BC485] tabular-nums">
                {summary.present}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3">
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Late</p>
              <p className="mt-1 text-lg font-bold text-[#B86E00] dark:text-[#F0B44C] tabular-nums">
                {summary.late}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAFBF9] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] p-3">
              <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">Absent</p>
              <p className="mt-1 text-lg font-bold text-[#C4332B] dark:text-[#F0726B] tabular-nums">
                {summary.absent}
              </p>
            </div>
          </div>
        </div>

        {/* Chronological Attendance History */}
        <div className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] overflow-hidden">
          <div className="bg-[#FAFBF9] dark:bg-[#101714] px-4 py-2.5 border-b border-[#E2E7E4] dark:border-[#25342C] flex items-center justify-between">
            <span className="text-xs font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              Recorded class sessions ({studentAttendance.length})
            </span>
            {studentLeaves.length > 0 && (
              <span className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                {studentLeaves.length} leave request{studentLeaves.length > 1 ? 's' : ''}
              </span>
            )}
          </div>

          {studentAttendance.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#55655C] dark:text-[#9EB0A6]">
              No attendance records marked for {student.fullName} yet.
            </div>
          ) : (
            <div className="max-h-60 overflow-y-auto divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
              {studentAttendance.map((rec) => (
                <div
                  key={rec.id}
                  className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-sm"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium text-[#202B25] dark:text-[#EDF3EF] tabular-nums">
                        {formatReadableDate(rec.date)}
                      </span>
                      <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        · {rec.batchName}
                      </span>
                      <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        · Marked by {rec.markedByName}
                        {rec.markedById ? ` (${rec.markedById})` : ''}
                        {rec.markedAtTime ? ` at ${rec.markedAtTime}` : ''}
                      </span>
                    </div>
                    {rec.note && (
                      <p className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                        Note: {rec.note}
                      </p>
                    )}
                    {rec.lastCorrectedBy && (
                      <p className="text-[11px] font-medium text-[#8C5400] dark:text-[#F0B44C]">
                        Corrected by {rec.lastCorrectedBy}
                        {rec.lastCorrectedAt ? ` on ${rec.lastCorrectedAt}` : ''}
                        {rec.lastCorrectionReason ? ` · Reason: “${rec.lastCorrectionReason}”` : ''}
                      </p>
                    )}
                    {rec.parentReply && (
                      <p className="text-xs text-[#1E5C3D] dark:text-[#63C794]">
                        Parent reply: “{rec.parentReply}”
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {rec.arrivalTime && (
                      <span className="text-xs text-[#55655C] dark:text-[#9EB0A6] tabular-nums">
                        {rec.arrivalTime}
                      </span>
                    )}
                    <StatusText status={rec.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
