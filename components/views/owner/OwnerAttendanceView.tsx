'use client';

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  BookOpen,
  Calendar,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Cloud,
  CloudOff,
  ExternalLink,
  FileEdit,
  History,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { EmptyState } from '@/components/ui/EmptyState';
import { AttendanceCorrectionModal } from '@/components/modals/AttendanceCorrectionModal';
import { AttendanceHistoryPanel } from '@/components/views/teacher/TeacherHistoryView';
import {
  buildWhatsAppClickToChatUrl,
  formatAbsenceParentMessage,
  launchFreeWhatsAppTab,
} from '@/lib/notification-engine';
import type { AttendanceRecord, AttendanceStatus, Batch } from '@/lib/types';
import {
  formatReadableDate,
  getCurrentTimeLabel,
  getTodayISO,
  getTodayShortWeekday,
  SCHEMA_LIMITS,
} from '@/lib/validation';

interface DraftEntry {
  status: AttendanceStatus;
  arrivalTime: string;
  note: string;
}

interface AbsentWhatsAppDispatchItem {
  studentId: string;
  studentName: string;
  parentName: string;
  parentPhone: string;
  waUrl: string;
}

interface SaveConfirmationSummary {
  batchName: string;
  subject: string;
  date: string;
  startTime: string;
  totalStudents: number;
  markedCount: number;
  presentCount: number;
  absentCount: number;
  lateCount: number;
  unmarkedCount: number;
  markedByName: string;
  markedById: string;
  markedAtTime: string;
  savedOffline: boolean;
  correctedCount: number;
  absentWhatsAppQueue: AbsentWhatsAppDispatchItem[];
}

export function AttendanceMarkerPanel({
  availableBatches,
  markedByName,
  markedById = 'owner',
  heading = 'Take attendance',
  subheading = 'Select a batch, mark each student Present, Absent, or Late in seconds, and save.',
}: {
  availableBatches: Batch[];
  markedByName: string;
  markedById?: string;
  heading?: string;
  subheading?: string;
}) {
  const searchParams = useSearchParams();
  const {
    students,
    parents,
    attendance,
    saveBatchAttendance,
    isOffline,
    simulatedOffline,
    setSimulatedOffline,
    pendingSyncCount,
    syncOfflineAttendance,
    addToast,
  } = useApp();

  const paramBatchId = searchParams.get('batchId') || '';
  const [activeTab, setActiveTab] = useState<'mark' | 'history'>('mark');
  const [manualBatchId, setManualBatchId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [studentSearch, setStudentSearch] = useState('');
  const [notifyParents, setNotifyParents] = useState(true);
  const [autoLaunchWhatsApp, setAutoLaunchWhatsApp] = useState(true);
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionError, setCorrectionError] = useState('');
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [editingSingleRecord, setEditingSingleRecord] = useState<AttendanceRecord | null>(null);
  const [lastConfirmation, setLastConfirmation] = useState<SaveConfirmationSummary | null>(null);

  const [localEditsByScope, setLocalEditsByScope] = useState<
    Record<string, Record<string, DraftEntry | null>>
  >({});

  const todayWeekday = getTodayShortWeekday();

  const selectedBatchId = useMemo(() => {
    if (manualBatchId && availableBatches.some((b) => b.id === manualBatchId)) {
      return manualBatchId;
    }
    if (paramBatchId && availableBatches.some((b) => b.id === paramBatchId)) {
      return paramBatchId;
    }
    return availableBatches[0]?.id || '';
  }, [manualBatchId, paramBatchId, availableBatches]);

  const selectedBatch = availableBatches.find((b) => b.id === selectedBatchId);
  const scopeKey = `${selectedBatchId}__${selectedDate}`;

  // Active students in the selected batch
  const batchStudents = useMemo(
    () =>
      students
        .filter((s) => s.batchId === selectedBatchId && s.status === 'active')
        .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber)),
    [students, selectedBatchId]
  );

  // Saved attendance records for this batch and date
  const existingRecordByStudentId = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const rec of attendance) {
      if (rec.batchId === selectedBatchId && rec.date === selectedDate) {
        map.set(rec.studentId, rec);
      }
    }
    return map;
  }, [attendance, selectedBatchId, selectedDate]);

  const existingRecordsCount = existingRecordByStudentId.size;
  const isCorrectionMode = existingRecordsCount > 0;

  // Drafts combine existing saved records with any unsaved local taps.
  // IMPORTANT: Unrecorded students are NEVER automatically marked Present or Absent; they start undefined ("Not marked").
  const drafts = useMemo(() => {
    const merged: Record<string, DraftEntry> = {};
    for (const s of batchStudents) {
      const existing = existingRecordByStudentId.get(s.id);
      if (existing) {
        merged[s.id] = {
          status: existing.status,
          arrivalTime: existing.arrivalTime,
          note: existing.note,
        };
      }
    }
    const overrides = localEditsByScope[scopeKey];
    if (overrides) {
      for (const [studentId, entry] of Object.entries(overrides)) {
        if (entry === null) {
          delete merged[studentId];
        } else {
          merged[studentId] = entry;
        }
      }
    }
    return merged;
  }, [batchStudents, existingRecordByStudentId, localEditsByScope, scopeKey]);

  // Filtered student list for search within batch
  const visibleStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return batchStudents;
    return batchStudents.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.rollNumber.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q)
    );
  }, [batchStudents, studentSearch]);

  // Identify how many already-saved records have their status changed inline
  const changedExistingStudents = useMemo(() => {
    return batchStudents.filter((s) => {
      const saved = existingRecordByStudentId.get(s.id);
      const current = drafts[s.id];
      return Boolean(saved && current && saved.status !== current.status);
    });
  }, [batchStudents, existingRecordByStudentId, drafts]);

  const hasUnsavedChanges = useMemo(() => {
    const overrides = localEditsByScope[scopeKey];
    return Boolean(overrides && Object.keys(overrides).length > 0);
  }, [localEditsByScope, scopeKey]);

  const setStudentStatus = (studentId: string, status: AttendanceStatus) => {
    setCorrectionError('');
    setLocalEditsByScope((prev) => {
      const scopeOverrides = prev[scopeKey] || {};
      const existing = scopeOverrides[studentId] || drafts[studentId];
      return {
        ...prev,
        [scopeKey]: {
          ...scopeOverrides,
          [studentId]: {
            status,
            arrivalTime:
              status === 'absent'
                ? ''
                : existing?.arrivalTime || getCurrentTimeLabel(),
            note: existing?.note || '',
          },
        },
      };
    });
  };

  const clearStudentStatus = (studentId: string) => {
    // Only allow clearing back to "Not marked" if not already saved in database
    if (existingRecordByStudentId.has(studentId)) return;
    setLocalEditsByScope((prev) => {
      const scopeOverrides = { ...(prev[scopeKey] || {}) };
      scopeOverrides[studentId] = null;
      return {
        ...prev,
        [scopeKey]: scopeOverrides,
      };
    });
  };

  const setStudentNote = (studentId: string, note: string) => {
    setCorrectionError('');
    setLocalEditsByScope((prev) => {
      const scopeOverrides = prev[scopeKey] || {};
      const existing = scopeOverrides[studentId] ||
        drafts[studentId] || {
          status: 'present' as AttendanceStatus,
          arrivalTime: getCurrentTimeLabel(),
          note: '',
        };
      return {
        ...prev,
        [scopeKey]: {
          ...scopeOverrides,
          [studentId]: { ...existing, note },
        },
      };
    });
  };

  // Convenient bulk action: Mark remaining "Not marked" students as Present
  const markRemainingPresent = () => {
    const nowTime = getCurrentTimeLabel();
    let newlyMarked = 0;
    setLocalEditsByScope((prev) => {
      const scopeOverrides = { ...(prev[scopeKey] || {}) };
      for (const s of batchStudents) {
        if (!drafts[s.id]) {
          scopeOverrides[s.id] = { status: 'present', arrivalTime: nowTime, note: '' };
          newlyMarked++;
        }
      }
      return { ...prev, [scopeKey]: scopeOverrides };
    });
    if (newlyMarked > 0) {
      addToast(
        'info',
        `Marked ${newlyMarked} remaining student${newlyMarked === 1 ? '' : 's'} Present`,
        'Review and click Save Attendance below to confirm.'
      );
    }
  };

  const resetUnsavedChanges = () => {
    setCorrectionError('');
    setCorrectionReason('');
    setLocalEditsByScope((prev) => {
      const next = { ...prev };
      delete next[scopeKey];
      return next;
    });
  };

  const counts = useMemo(() => {
    let present = 0;
    let late = 0;
    let absent = 0;
    let unmarked = 0;
    for (const s of batchStudents) {
      const d = drafts[s.id];
      if (!d) unmarked++;
      else if (d.status === 'present') present++;
      else if (d.status === 'late') late++;
      else absent++;
    }
    const marked = present + late + absent;
    return { present, late, absent, unmarked, marked };
  }, [batchStudents, drafts]);

  const handleSave = async () => {
    if (!selectedBatchId || !selectedBatch) return;
    setCorrectionError('');

    // Require an explicit reason if any already-saved student status was changed inline
    if (changedExistingStudents.length > 0) {
      const hasReasonForEveryChanged = changedExistingStudents.every((s) => {
        const saved = existingRecordByStudentId.get(s.id);
        const draft = drafts[s.id];
        const noteChanged = draft && draft.note.trim().length >= 3 && draft.note !== saved?.note;
        return noteChanged || correctionReason.trim().length >= 3;
      });

      if (!hasReasonForEveryChanged) {
        setCorrectionError(
          `Please enter a reason for changing ${changedExistingStudents.map((s) => s.fullName).join(', ')}'s saved attendance record.`
        );
        return;
      }
    }

    // Only save students who have been explicitly marked (never auto-mark unrecorded students as Absent)
    const entries = batchStudents
      .filter((s) => Boolean(drafts[s.id]))
      .map((s) => ({
        studentId: s.id,
        status: drafts[s.id].status,
        arrivalTime: drafts[s.id].arrivalTime,
        note: drafts[s.id].note,
      }));

    if (entries.length === 0) return;

    const markingTimeLabel = getCurrentTimeLabel();
    const wasOffline = isOffline;
    const correctedCountNow = changedExistingStudents.length;

    setSaving(true);
    const ok = await saveBatchAttendance({
      batchId: selectedBatchId,
      date: selectedDate,
      markedByName,
      markedById,
      correctionReason: correctionReason.trim() || undefined,
      entries,
      notifyParents,
    });
    setSaving(false);

    if (ok) {
      // Build Free Automatic WhatsApp Dispatch Queue for all absent students whose parents opted in
      const absentWhatsAppQueue: AbsentWhatsAppDispatchItem[] = [];
      if (notifyParents) {
        for (const entry of entries) {
          if (entry.status !== 'absent') continue;
          const stu = batchStudents.find((s) => s.id === entry.studentId);
          if (!stu) continue;
          const par = parents.find((p) => p.id === stu.parentId);
          if (par && par.whatsappOptIn === false) continue;
          const msg = formatAbsenceParentMessage(
            stu.fullName,
            selectedBatch.startTime,
            selectedBatch.name
          );
          absentWhatsAppQueue.push({
            studentId: stu.id,
            studentName: stu.fullName,
            parentName: stu.parentName,
            parentPhone: stu.parentPhone,
            waUrl: buildWhatsAppClickToChatUrl(stu.parentPhone, msg),
          });
        }
      }

      // Automatically launch the free pre-filled WhatsApp message if enabled
      if (notifyParents && autoLaunchWhatsApp && absentWhatsAppQueue.length > 0 && !wasOffline) {
        const firstAbsent = absentWhatsAppQueue[0];
        const firstMsg = formatAbsenceParentMessage(
          firstAbsent.studentName,
          selectedBatch.startTime,
          selectedBatch.name
        );
        launchFreeWhatsAppTab(firstAbsent.parentPhone, firstMsg);
      }

      setLocalEditsByScope((prev) => {
        const next = { ...prev };
        delete next[scopeKey];
        return next;
      });
      setCorrectionReason('');
      setLastConfirmation({
        batchName: selectedBatch.name,
        subject: selectedBatch.subject,
        date: selectedDate,
        startTime: `${selectedBatch.startTime} – ${selectedBatch.endTime}`,
        totalStudents: batchStudents.length,
        markedCount: entries.length,
        presentCount: counts.present,
        absentCount: counts.absent,
        lateCount: counts.late,
        unmarkedCount: counts.unmarked,
        markedByName,
        markedById,
        markedAtTime: markingTimeLabel,
        savedOffline: wasOffline,
        correctedCount: correctedCountNow,
        absentWhatsAppQueue,
      });
    }
  };

  const handleSyncOffline = async () => {
    setSyncing(true);
    await syncOfflineAttendance();
    setSyncing(false);
  };

  // Scope attendance records for the history tab
  const scopedHistoryRecords = useMemo(() => {
    const allowedBatchIds = new Set(availableBatches.map((b) => b.id));
    return attendance.filter((a) => allowedBatchIds.has(a.batchId));
  }, [attendance, availableBatches]);

  return (
    <div className="space-y-6">
      {/* Top Header + Mode Tabs + Offline Simulator Toggle */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#202B25] dark:text-[#EDF3EF]">
            {heading}
          </h2>
          <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">{subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Offline Mode Toggle for Field / Connectivity Testing */}
          <button
            type="button"
            onClick={() => setSimulatedOffline(!simulatedOffline)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-bold border transition-all cursor-pointer min-h-[40px] ${
              isOffline
                ? 'bg-[#FDF3E3] text-[#B86E00] border-[#F0D9AD] dark:bg-[#2A2012] dark:text-[#F0B44C] dark:border-[#4D3A1E]'
                : 'bg-white dark:bg-[#17211C] text-[#55655C] dark:text-[#9EB0A6] border-[#E2E7E4] dark:border-[#25342C] hover:border-[#26734D]'
            }`}
            title="Toggle temporary offline mode to test offline attendance saving and sync"
          >
            {isOffline ? (
              <>
                <WifiOff className="h-3.5 w-3.5 text-[#B86E00]" />
                <span>Offline Mode Active (Tap to Go Online)</span>
              </>
            ) : (
              <>
                <Wifi className="h-3.5 w-3.5 text-[#26734D]" />
                <span>Online · Test Offline Mode</span>
              </>
            )}
          </button>

          {/* Tab Switcher: Mark Attendance vs History & Audit Log */}
          <div className="inline-flex rounded-xl bg-white dark:bg-[#17211C] p-1 border border-[#E2E7E4] dark:border-[#25342C]">
            <button
              type="button"
              onClick={() => setActiveTab('mark')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'mark'
                  ? 'bg-[#26734D] text-white'
                  : 'text-[#55655C] dark:text-[#9EB0A6] hover:text-[#202B25] dark:hover:text-[#EDF3EF]'
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Mark Attendance
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                activeTab === 'history'
                  ? 'bg-[#26734D] text-white'
                  : 'text-[#55655C] dark:text-[#9EB0A6] hover:text-[#202B25] dark:hover:text-[#EDF3EF]'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Attendance History ({scopedHistoryRecords.length})
            </button>
          </div>
        </div>
      </div>

      {/* Offline Queue / Sync Status Banner */}
      {(isOffline || pendingSyncCount > 0) && (
        <div
          className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            isOffline
              ? 'bg-[#FDF7EC] dark:bg-[#2A2012] border-[#F0D9AD] dark:border-[#4D3A1E]'
              : 'bg-[#E6F2EC] dark:bg-[#1A3326] border-[#B8DEC8] dark:border-[#2A523D]'
          }`}
        >
          <div className="flex items-start gap-3">
            {isOffline ? (
              <CloudOff className="h-5 w-5 text-[#B86E00] shrink-0 mt-0.5" />
            ) : (
              <Cloud className="h-5 w-5 text-[#26734D] shrink-0 mt-0.5" />
            )}
            <div className="text-xs space-y-0.5">
              <p className="font-bold text-[#202B25] dark:text-[#EDF3EF]">
                {isOffline
                  ? 'Working Offline — Temporary Offline Attendance Enabled'
                  : `${pendingSyncCount} Offline Attendance Record${pendingSyncCount === 1 ? '' : 's'} Ready to Sync`}
              </p>
              <p className="text-[#55655C] dark:text-[#9EB0A6]">
                {isOffline
                  ? `You can continue taking attendance normally. Entries are saved on this device (${pendingSyncCount} waiting to sync) and will sync without duplicates when internet returns.`
                  : 'Internet connection is active. Click Sync Now to upload waiting offline records.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isOffline ? (
              <button
                type="button"
                onClick={() => setSimulatedOffline(false)}
                className="rounded-xl bg-[#26734D] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1F5F3F] cursor-pointer whitespace-nowrap"
              >
                Reconnect & Sync
              </button>
            ) : (
              pendingSyncCount > 0 && (
                <button
                  type="button"
                  onClick={handleSyncOffline}
                  disabled={syncing}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#26734D] px-4 py-2 text-xs font-bold text-white hover:bg-[#1F5F3F] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
                  {syncing ? 'Syncing...' : `Sync Now (${pendingSyncCount})`}
                </button>
              )
            )}
          </div>
        </div>
      )}

      {activeTab === 'history' ? (
        <AttendanceHistoryPanel
          records={scopedHistoryRecords}
          batches={availableBatches}
          actorName={markedByName}
          actorId={markedById}
          heading=""
          subheading=""
        />
      ) : (
        <>
          {/* Step 1: Today's Assigned Batches Quick Selector Cards */}
          {availableBatches.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6]">
                  1. Select Batch ({availableBatches.length} assigned)
                </p>
                <span className="text-xs text-[#55655C] dark:text-[#9EB0A6]">
                  Today: {todayWeekday}, {formatReadableDate(getTodayISO())}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {availableBatches.map((batch) => {
                  const isSelected = batch.id === selectedBatchId;
                  const activeCount = students.filter(
                    (s) => s.batchId === batch.id && s.status === 'active'
                  ).length;
                  const markedForDate = attendance.filter(
                    (a) => a.batchId === batch.id && a.date === selectedDate
                  );
                  const pendingSyncForBatch = markedForDate.some(
                    (a) => a.syncStatus === 'pending_sync'
                  );
                  const isTodayBatch = batch.scheduleDays.includes(todayWeekday);

                  return (
                    <button
                      key={batch.id}
                      type="button"
                      onClick={() => {
                        setManualBatchId(batch.id);
                        setLastConfirmation(null);
                      }}
                      className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                        isSelected
                          ? 'bg-[#E6F2EC] dark:bg-[#1A3326] border-[#26734D] ring-2 ring-[#26734D]/25'
                          : 'bg-white dark:bg-[#17211C] border-[#E2E7E4] dark:border-[#25342C] hover:border-[#26734D]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-bold text-[#202B25] dark:text-[#EDF3EF] line-clamp-1">
                          {batch.name}
                        </span>
                        {pendingSyncForBatch ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#FDF3E3] px-2 py-0.5 text-[10px] font-bold text-[#B86E00] shrink-0">
                            Waiting sync
                          </span>
                        ) : markedForDate.length > 0 ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#26734D] px-2 py-0.5 text-[10px] font-bold text-white shrink-0">
                            {markedForDate.length}/{activeCount} Saved
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-[#EFEFEF] dark:bg-[#25342C] px-2 py-0.5 text-[10px] font-bold text-[#55655C] dark:text-[#9EB0A6] shrink-0">
                            Not marked
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs font-medium text-[#55655C] dark:text-[#9EB0A6]">
                        {batch.subject} · {batch.startTime}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#55655C] dark:text-[#9EB0A6]">
                        <span>{activeCount} active students</span>
                        {isTodayBatch && (
                          <span className="font-semibold text-[#26734D] dark:text-[#69C996]">
                            Scheduled today
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Save Confirmation Banner */}
          {lastConfirmation && (
            <div className="rounded-2xl border-2 border-[#26734D] bg-[#E6F2EC]/80 dark:bg-[#162C21] p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-[#26734D] text-white flex items-center justify-center shrink-0">
                    <CheckCircle2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-[#202B25] dark:text-[#EDF3EF]">
                        Attendance Confirmed — {lastConfirmation.batchName}
                      </h3>
                      {lastConfirmation.savedOffline ? (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#FDF3E3] px-2.5 py-0.5 text-xs font-bold text-[#B86E00] border border-[#F0D9AD]">
                          <CloudOff className="h-3.5 w-3.5" />
                          Saved offline — waiting to sync
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#26734D] px-2.5 py-0.5 text-xs font-bold text-white">
                          <Check className="h-3.5 w-3.5" />
                          Saved & Synced
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#55655C] dark:text-[#9EB0A6] mt-0.5">
                      {lastConfirmation.subject} · {formatReadableDate(lastConfirmation.date)} · Class time:{' '}
                      {lastConfirmation.startTime}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setLastConfirmation(null)}
                  className="self-start sm:self-center text-xs font-semibold text-[#55655C] hover:text-[#202B25] dark:text-[#9EB0A6] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-2 border-t border-[#26734D]/20 text-xs">
                <div className="rounded-xl bg-white/90 dark:bg-[#101714] px-3 py-2">
                  <span className="text-[#55655C] dark:text-[#9EB0A6] block">Marked Count</span>
                  <strong className="text-sm text-[#202B25] dark:text-[#EDF3EF]">
                    {lastConfirmation.markedCount} / {lastConfirmation.totalStudents} students
                  </strong>
                </div>
                <div className="rounded-xl bg-white/90 dark:bg-[#101714] px-3 py-2">
                  <span className="text-[#55655C] dark:text-[#9EB0A6] block">Breakdown</span>
                  <strong className="text-sm text-[#202B25] dark:text-[#EDF3EF]">
                    {lastConfirmation.presentCount}P · {lastConfirmation.absentCount}A ·{' '}
                    {lastConfirmation.lateCount}L
                  </strong>
                </div>
                <div className="rounded-xl bg-white/90 dark:bg-[#101714] px-3 py-2">
                  <span className="text-[#55655C] dark:text-[#9EB0A6] block">Not Marked</span>
                  <strong className="text-sm text-[#55655C] dark:text-[#9EB0A6]">
                    {lastConfirmation.unmarkedCount} left unrecorded
                  </strong>
                </div>
                <div className="rounded-xl bg-white/90 dark:bg-[#101714] px-3 py-2">
                  <span className="text-[#55655C] dark:text-[#9EB0A6] block">Teacher & ID</span>
                  <strong className="text-sm text-[#202B25] dark:text-[#EDF3EF]">
                    {lastConfirmation.markedByName} ({lastConfirmation.markedById})
                  </strong>
                </div>
                <div className="rounded-xl bg-white/90 dark:bg-[#101714] px-3 py-2">
                  <span className="text-[#55655C] dark:text-[#9EB0A6] block">Actual Marking Time</span>
                  <strong className="text-sm text-[#202B25] dark:text-[#EDF3EF]">
                    {lastConfirmation.markedAtTime}
                  </strong>
                </div>
              </div>

              {/* Free Automatic WhatsApp Dispatch Queue for Absent Students */}
              {lastConfirmation.absentWhatsAppQueue.length > 0 && (
                <div className="rounded-xl bg-white dark:bg-[#101714] border border-[#26734D]/30 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MessageCircle className="h-4 w-4 text-[#26734D]" />
                      <p className="text-xs font-bold text-[#202B25] dark:text-[#EDF3EF]">
                        Free Automatic WhatsApp Dispatch ({lastConfirmation.absentWhatsAppQueue.length}{' '}
                        Absent Student{lastConfirmation.absentWhatsAppQueue.length === 1 ? '' : 's'})
                      </p>
                    </div>
                    <span className="text-[11px] font-semibold text-[#26734D] dark:text-[#69C996]">
                      100% Free Tier · Pre-filled Structured Alert Ready
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {lastConfirmation.absentWhatsAppQueue.map((item) => (
                      <a
                        key={item.studentId}
                        href={item.waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#26734D] hover:bg-[#1E5C3D] px-3 py-1.5 text-xs font-bold text-white transition-colors"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        Send Free WhatsApp to {item.parentName} ({item.studentName})
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Attendance Screen Header Card (6 Required Header Details + Dropdowns) */}
          <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6] mb-1.5">
                  Batch / Class Session
                </label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => {
                    setManualBatchId(e.target.value);
                    setLastConfirmation(null);
                  }}
                  className="w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                >
                  {availableBatches.length === 0 && <option value="">No batches available</option>}
                  {availableBatches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} — {b.subject} ({b.startTime} – {b.endTime})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6] mb-1.5">
                  Session Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setLastConfirmation(null);
                  }}
                  className="w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] px-3.5 py-2.5 text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[44px]"
                />
              </div>
            </div>

            {/* Required Header Summary Grid: Batch Name, Subject, Date, Class Start Time, Total Students, Marked Count */}
            {selectedBatch && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-[#E2E7E4] dark:border-[#25342C]">
                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] p-3 border border-[#E2E7E4] dark:border-[#25342C]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6] block">
                    Batch Name
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#202B25] dark:text-[#EDF3EF] truncate">
                    {selectedBatch.name}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] p-3 border border-[#E2E7E4] dark:border-[#25342C]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6] flex items-center gap-1">
                    <BookOpen className="h-3 w-3 text-[#26734D]" /> Subject
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#202B25] dark:text-[#EDF3EF] truncate">
                    {selectedBatch.subject}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] p-3 border border-[#E2E7E4] dark:border-[#25342C]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6] flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-[#26734D]" /> Date
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#202B25] dark:text-[#EDF3EF]">
                    {formatReadableDate(selectedDate)}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] p-3 border border-[#E2E7E4] dark:border-[#25342C]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6] flex items-center gap-1">
                    <Clock className="h-3 w-3 text-[#26734D]" /> Class Start Time
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#202B25] dark:text-[#EDF3EF]">
                    {selectedBatch.startTime}
                  </p>
                </div>

                <div className="rounded-xl bg-[#F7F8F6] dark:bg-[#101714] p-3 border border-[#E2E7E4] dark:border-[#25342C]">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#55655C] dark:text-[#9EB0A6] flex items-center gap-1">
                    <Users className="h-3 w-3 text-[#26734D]" /> Total Students
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#202B25] dark:text-[#EDF3EF] tabular-nums">
                    {batchStudents.length} active
                  </p>
                </div>

                <div className="rounded-xl bg-[#E6F2EC] dark:bg-[#1A3326] p-3 border border-[#26734D]/30">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#26734D] dark:text-[#69C996] block">
                    Marked Count
                  </span>
                  <p className="mt-1 text-sm font-bold text-[#26734D] dark:text-[#69C996] tabular-nums">
                    {counts.marked} / {batchStudents.length} marked
                  </p>
                </div>
              </div>
            )}

            {/* Status Summary Badges (Green Present, Red Absent, Amber Late, Grey Not marked) + Bulk Action + Student Search */}
            {batchStudents.length > 0 && (
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-3 border-t border-[#E2E7E4] dark:border-[#25342C]">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E9F5EE] dark:bg-[#1A3326] px-3 py-1.5 text-[#1E7A4C] dark:text-[#69C996] border border-[#26734D]/20">
                    <span className="h-2 w-2 rounded-full bg-[#26734D]" />
                    Present: {counts.present}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDECEB] dark:bg-[#331A19] px-3 py-1.5 text-[#C4332B] dark:text-[#F0726B] border border-[#C4332B]/20">
                    <span className="h-2 w-2 rounded-full bg-[#C4332B]" />
                    Absent: {counts.absent}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FDF3E3] dark:bg-[#2F2312] px-3 py-1.5 text-[#B86E00] dark:text-[#F0B44C] border border-[#B86E00]/20">
                    <span className="h-2 w-2 rounded-full bg-[#B86E00]" />
                    Late: {counts.late}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EFEFEF] dark:bg-[#25342C] px-3 py-1.5 text-[#616A65] dark:text-[#9EB0A6] border border-[#D5DDD8] dark:border-[#35483E]">
                    <span className="h-2 w-2 rounded-full bg-[#616A65]" />
                    Not marked: {counts.unmarked}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Search Students Input */}
                  <div className="relative flex-1 sm:w-60">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#55655C] dark:text-[#9EB0A6]" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search student or ID..."
                      className="w-full rounded-xl bg-[#F7F8F6] dark:bg-[#101714] border border-[#E2E7E4] dark:border-[#25342C] pl-9 pr-3 py-2 text-xs font-medium text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none min-h-[40px]"
                    />
                  </div>

                  {/* Convenient Bulk Action for Remaining Unmarked Students */}
                  <button
                    type="button"
                    onClick={markRemainingPresent}
                    disabled={counts.unmarked === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#26734D] bg-[#E6F2EC]/60 dark:bg-[#1A3326] px-3.5 py-2 text-xs font-bold text-[#26734D] dark:text-[#63C794] hover:bg-[#26734D] hover:text-white disabled:opacity-40 transition-colors min-h-[40px] whitespace-nowrap cursor-pointer"
                  >
                    <CheckCheck className="h-4 w-4" />
                    Mark remaining Present ({counts.unmarked})
                  </button>

                  {hasUnsavedChanges && (
                    <button
                      type="button"
                      onClick={resetUnsavedChanges}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-3 py-2 text-xs font-semibold text-[#55655C] dark:text-[#9EB0A6] hover:text-[#202B25] min-h-[40px] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  )}
                </div>
              </div>
            )}

            {isCorrectionMode && (
              <div className="rounded-xl bg-[#FDF7EC] dark:bg-[#2A2012] border border-[#F0D9AD] dark:border-[#4D3A1E] px-4 py-3 flex items-start gap-2.5 text-xs text-[#8C5400] dark:text-[#F0B44C]">
                <FileEdit className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Existing Session Loaded:</span> {existingRecordsCount} of{' '}
                  {batchStudents.length} students already have saved attendance for {selectedBatch?.name} on{' '}
                  {formatReadableDate(selectedDate)}. Any unrecorded students remain{' '}
                  <strong>Not marked</strong>. To change an already-saved student, tap a new status and provide a correction reason, or click{' '}
                  <strong>Correct / History</strong> on that row.
                </div>
              </div>
            )}
          </div>

          {/* Student List */}
          {availableBatches.length === 0 ? (
            <EmptyState
              icon={CheckCheck}
              title="No assigned batches ready for attendance"
              description="You can only mark or correct attendance for batches assigned to your account."
            />
          ) : batchStudents.length === 0 ? (
            <EmptyState
              icon={CheckCheck}
              title={`No active students in ${selectedBatch?.name || 'this batch'}`}
              description="Add active students to this batch first to take attendance."
            />
          ) : visibleStudents.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No students match your search"
              description="Try searching by another student name or Student ID."
            />
          ) : (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] divide-y divide-[#E2E7E4] dark:divide-[#25342C]">
                {visibleStudents.map((student) => {
                  const entry = drafts[student.id];
                  const savedRec = existingRecordByStudentId.get(student.id);
                  const isChangedFromSaved = Boolean(
                    savedRec && entry && savedRec.status !== entry.status
                  );

                  return (
                    <div
                      key={student.id}
                      className={`p-4 sm:p-5 space-y-3 transition-colors ${
                        !entry
                          ? 'bg-white dark:bg-[#17211C]'
                          : entry.status === 'present'
                            ? 'bg-[#26734D]/[0.03]'
                            : entry.status === 'absent'
                              ? 'bg-[#C4332B]/[0.03]'
                              : 'bg-[#B86E00]/[0.03]'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
                        {/* Left: Student Name, Student ID, Status Indicator & Audit Info */}
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-base sm:text-lg font-bold text-[#202B25] dark:text-[#EDF3EF]">
                              {student.fullName}
                            </p>
                            <span className="inline-flex items-center rounded-md bg-[#F7F8F6] dark:bg-[#101714] px-2.5 py-0.5 text-xs font-bold text-[#26734D] dark:text-[#69C996] border border-[#E2E7E4] dark:border-[#25342C]">
                              ID: {student.rollNumber}
                            </span>

                            {/* Status & Sync Pill */}
                            {!entry ? (
                              <span className="inline-flex items-center rounded-md bg-[#EFEFEF] dark:bg-[#25342C] px-2.5 py-0.5 text-xs font-bold text-[#616A65] dark:text-[#A3B2A9]">
                                Not marked
                              </span>
                            ) : isChangedFromSaved ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#FDF3E3] px-2.5 py-0.5 text-xs font-bold text-[#B86E00] border border-[#F0D9AD]">
                                Unsaved correction ({savedRec?.status.toUpperCase()} →{' '}
                                {entry.status.toUpperCase()})
                              </span>
                            ) : savedRec ? (
                              savedRec.syncStatus === 'pending_sync' ? (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#FDF3E3] px-2.5 py-0.5 text-xs font-bold text-[#B86E00] border border-[#F0D9AD]">
                                  <CloudOff className="h-3.5 w-3.5" />
                                  Saved offline (waiting to sync)
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-md bg-[#E9F5EE] dark:bg-[#1A3326] px-2.5 py-0.5 text-xs font-bold text-[#1E7A4C] dark:text-[#69C996]">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Saved
                                </span>
                              )
                            ) : (
                              <span className="inline-flex items-center rounded-md bg-[#E6F2EC] dark:bg-[#1A3326] px-2.5 py-0.5 text-xs font-semibold text-[#26734D] dark:text-[#69C996]">
                                Ready to save
                              </span>
                            )}
                          </div>

                          <p className="text-xs sm:text-sm text-[#4A5A51] dark:text-[#B0C2B8] tabular-nums leading-relaxed">
                            Parent: {student.parentName} ({student.parentPhone})
                            {entry?.arrivalTime ? ` · Arrival: ${entry.arrivalTime}` : ''}
                            {savedRec
                              ? ` · Marked by ${savedRec.markedByName}${savedRec.markedById ? ` (${savedRec.markedById})` : ''}${savedRec.markedAtTime ? ` at ${savedRec.markedAtTime}` : ''}`
                              : ''}
                          </p>

                          {/* Show correction history summary if this student record was previously corrected */}
                          {savedRec && (savedRec.correctionCount || 0) > 0 && (
                            <p className="text-xs font-semibold text-[#8C5400] dark:text-[#F0B44C] flex items-center gap-1">
                              <ShieldCheck className="h-4 w-4 shrink-0" />
                              <span>
                                Corrected by {savedRec.lastCorrectedBy}
                                {savedRec.lastCorrectedAt ? ` on ${savedRec.lastCorrectedAt}` : ''}
                                {savedRec.previousStatus
                                  ? ` (${savedRec.previousStatus.toUpperCase()} → ${savedRec.status.toUpperCase()})`
                                  : ''}
                                {savedRec.lastCorrectionReason
                                  ? ` · Reason: “${savedRec.lastCorrectionReason}”`
                                  : ''}
                              </span>
                            </p>
                          )}
                        </div>

                        {/* Right: Large Touch-Friendly Present (Green), Absent (Red), Late (Amber) Buttons */}
                        <div className="flex flex-col sm:flex-row sm:flex-nowrap items-stretch sm:items-center gap-2 shrink-0">
                          <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
                            {/* Present Button — Forest Green */}
                            <button
                              type="button"
                              onClick={() => setStudentStatus(student.id, 'present')}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 sm:px-4 py-3 text-sm sm:text-base font-bold border transition-all min-h-[50px] cursor-pointer ${
                                entry?.status === 'present'
                                  ? 'bg-[#26734D] text-white border-[#26734D] shadow-sm ring-2 ring-[#26734D]/25'
                                  : 'bg-white dark:bg-[#101714] text-[#202B25] dark:text-[#EDF3EF] border-[#E2E7E4] dark:border-[#25342C] hover:border-[#26734D] hover:text-[#26734D]'
                              }`}
                            >
                              <Check className="h-4 w-4 shrink-0" />
                              <span>Present</span>
                            </button>

                            {/* Absent Button — Red */}
                            <button
                              type="button"
                              onClick={() => setStudentStatus(student.id, 'absent')}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 sm:px-4 py-3 text-sm sm:text-base font-bold border transition-all min-h-[50px] cursor-pointer ${
                                entry?.status === 'absent'
                                  ? 'bg-[#C4332B] text-white border-[#C4332B] shadow-sm ring-2 ring-[#C4332B]/25'
                                  : 'bg-white dark:bg-[#101714] text-[#202B25] dark:text-[#EDF3EF] border-[#E2E7E4] dark:border-[#25342C] hover:border-[#C4332B] hover:text-[#C4332B]'
                              }`}
                            >
                              <X className="h-4 w-4 shrink-0" />
                              <span>Absent</span>
                            </button>

                            {/* Late Button — Amber */}
                            <button
                              type="button"
                              onClick={() => setStudentStatus(student.id, 'late')}
                              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 sm:px-4 py-3 text-sm sm:text-base font-bold border transition-all min-h-[50px] cursor-pointer ${
                                entry?.status === 'late'
                                  ? 'bg-[#B86E00] text-white border-[#B86E00] shadow-sm ring-2 ring-[#B86E00]/25'
                                  : 'bg-white dark:bg-[#101714] text-[#202B25] dark:text-[#EDF3EF] border-[#E2E7E4] dark:border-[#25342C] hover:border-[#B86E00] hover:text-[#B86E00]'
                              }`}
                            >
                              <Clock className="h-4 w-4 shrink-0" />
                              <span>Late</span>
                            </button>
                          </div>

                          {/* Individual Correction / History Modal Button on Saved Records, or Clear on Unsaved Draft */}
                          {savedRec ? (
                            <button
                              type="button"
                              onClick={() => setEditingSingleRecord(savedRec)}
                              title="Open authorized correction & audit log for this student"
                              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E2E7E4] dark:border-[#25342C] bg-[#F7F8F6] dark:bg-[#101714] px-3.5 py-2.5 text-xs sm:text-sm font-bold text-[#202B25] dark:text-[#EDF3EF] hover:border-[#26734D] hover:text-[#26734D] min-h-[48px] cursor-pointer whitespace-nowrap"
                            >
                              <FileEdit className="h-4 w-4" />
                              <span>Correct / Log</span>
                            </button>
                          ) : (
                            entry && (
                              <button
                                type="button"
                                onClick={() => clearStudentStatus(student.id)}
                                title="Reset to Not marked"
                                className="inline-flex items-center justify-center rounded-xl border border-[#E2E7E4] dark:border-[#25342C] bg-[#F7F8F6] dark:bg-[#101714] px-3 py-2.5 text-xs sm:text-sm font-semibold text-[#55655C] hover:text-[#202B25] min-h-[48px] cursor-pointer"
                              >
                                Clear
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      {/* Optional Note or Required Inline Correction Reason */}
                      {entry && (
                        <div className="flex flex-col sm:flex-row gap-2.5">
                          <input
                            type="text"
                            value={entry.note}
                            onChange={(e) => setStudentNote(student.id, e.target.value)}
                            maxLength={SCHEMA_LIMITS.NOTE_MAX}
                            placeholder={
                              isChangedFromSaved
                                ? 'Required reason for changing saved attendance (e.g. Reached late due to bus delay)...'
                                : 'Optional note for parent or attendance register...'
                            }
                            className={`flex-1 rounded-xl px-3.5 py-2 text-xs text-[#202B25] dark:text-[#EDF3EF] focus:outline-none min-h-[38px] border ${
                              isChangedFromSaved
                                ? 'bg-[#FDF7EC] dark:bg-[#241C11] border-[#B86E00] focus:border-[#B86E00]'
                                : 'bg-[#F7F8F6] dark:bg-[#101714] border-[#E2E7E4] dark:border-[#25342C] focus:border-[#26734D]'
                            }`}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Bottom Save & Audit Bar */}
              <div className="rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-5 space-y-4">
                {changedExistingStudents.length > 0 && (
                  <div className="space-y-2 rounded-xl bg-[#FDF7EC] dark:bg-[#2A2012] border border-[#F0D9AD] dark:border-[#4D3A1E] p-4">
                    <label className="block text-xs font-bold uppercase tracking-wider text-[#8C5400] dark:text-[#F0B44C]">
                      Authorized Correction Reason Required ({changedExistingStudents.length} record
                      {changedExistingStudents.length === 1 ? '' : 's'} modified) *
                    </label>
                    <input
                      type="text"
                      value={correctionReason}
                      onChange={(e) => {
                        setCorrectionReason(e.target.value);
                        setCorrectionError('');
                      }}
                      placeholder="Enter reason for correcting saved attendance (e.g. Arrived late after school exam)..."
                      className="w-full rounded-xl bg-white dark:bg-[#101714] border border-[#F0D9AD] dark:border-[#4D3A1E] px-3.5 py-2.5 text-sm text-[#202B25] dark:text-[#EDF3EF] focus:border-[#26734D] focus:outline-none"
                    />
                    <p className="text-[11px] text-[#8C5400] dark:text-[#F0B44C]">
                      Will be logged under <strong>{markedByName}</strong> (ID: {markedById}) with
                      exact date and timestamp.
                    </p>
                  </div>
                )}

                {correctionError && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#C4332B]/30 bg-[#FDECEB] px-3.5 py-2.5 text-xs font-semibold text-[#C4332B]">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{correctionError}</span>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-2.5">
                    <label className="flex items-start sm:items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={notifyParents}
                        onChange={(e) => setNotifyParents(e.target.checked)}
                        className="mt-0.5 sm:mt-0 h-5 w-5 shrink-0 rounded border-[#C6D0CA] text-[#26734D] focus:ring-[#26734D]"
                      />
                      <span className="text-sm sm:text-base font-medium text-[#202B25] dark:text-[#EDF3EF]">
                        Send free In-App & Push attendance updates to parents right away
                      </span>
                    </label>
                    {notifyParents && (
                      <label className="flex items-start sm:items-center gap-3 cursor-pointer pl-8">
                        <input
                          type="checkbox"
                          checked={autoLaunchWhatsApp}
                          onChange={(e) => setAutoLaunchWhatsApp(e.target.checked)}
                          className="mt-0.5 sm:mt-0 h-5 w-5 shrink-0 rounded border-[#C6D0CA] text-[#26734D] focus:ring-[#26734D]"
                        />
                        <span className="text-xs sm:text-sm font-semibold text-[#26734D] dark:text-[#69C996]">
                          Automatically launch free WhatsApp message for absent students on save (No paid API needed)
                        </span>
                      </label>
                    )}
                    {counts.unmarked > 0 && (
                      <p className="text-xs sm:text-sm text-[#55655C] dark:text-[#9EB0A6] pl-8">
                        {counts.unmarked} student{counts.unmarked === 1 ? ' is' : 's are'}{' '}
                        <strong>Not marked</strong> and will not be automatically marked Absent.
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving || counts.marked === 0}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-6 py-3.5 text-base font-bold text-white hover:bg-[#1E5C3D] disabled:opacity-50 transition-colors min-h-[52px] whitespace-nowrap cursor-pointer shadow-sm"
                  >
                    <Save className="h-5 w-5" />
                    {saving
                      ? 'Saving attendance...'
                      : isOffline
                        ? `Save Offline (${counts.marked}/${batchStudents.length} marked)`
                        : changedExistingStudents.length > 0
                          ? `Save Attendance & Corrections (${counts.marked}/${batchStudents.length})`
                          : `Save Attendance (${counts.marked}/${batchStudents.length} marked)`}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Individual Student Correction & Audit Log Modal */}
      <AttendanceCorrectionModal
        open={Boolean(editingSingleRecord)}
        onClose={() => setEditingSingleRecord(null)}
        record={editingSingleRecord}
        correctedByName={markedByName}
        correctedById={markedById}
      />
    </div>
  );
}

export function OwnerAttendanceView() {
  const { batches, institute, userProfile } = useApp();
  const activeBatches = batches.filter((b) => b.status === 'active');

  return (
    <AttendanceMarkerPanel
      availableBatches={activeBatches}
      markedByName={institute?.ownerName || 'Institute Owner'}
      markedById={userProfile?.uid || 'owner'}
      heading="Attendance"
      subheading="Mark daily attendance in seconds, review correction history, or sync offline entries."
    />
  );
}
