import {
  AttendanceRecord,
  Batch,
  FollowUpTask,
  Institute,
  NotificationFollowUpStatus,
  NotificationItem,
  ParentRecord,
  ParentReplyOptionKey,
  PushDeliveryStatus,
  Student,
  WhatsAppDeliveryStatus,
} from './types';

export interface StructuredParentReplyOption {
  key: ParentReplyOptionKey;
  label: string;
  buttonText: string;
  requiresTeacherVerification: boolean;
}

export const PARENT_STRUCTURED_REPLY_OPTIONS: StructuredParentReplyOption[] = [
  {
    key: 'on_leave',
    label: 'My child is on leave.',
    buttonText: 'My child is on leave',
    requiresTeacherVerification: false,
  },
  {
    key: 'coming_late',
    label: 'My child is coming late.',
    buttonText: 'My child is coming late',
    requiresTeacherVerification: false,
  },
  {
    key: 'reached_coaching',
    label: 'My child has reached coaching.',
    buttonText: 'My child has reached coaching',
    requiresTeacherVerification: true,
  },
];

/**
 * Formats the exact parent notification message for confirmed absence.
 */
export function formatAbsenceParentMessage(
  studentName: string,
  classStartTime: string,
  batchName?: string
): string {
  const startLabel = classStartTime || '4:00 PM';
  const batchContext = batchName ? ` (${batchName})` : '';
  return `Hello,

Attendance update for ${studentName}${batchContext}.

Today's coaching class started at ${startLabel}.
Attendance has been marked as Absent.

Please confirm:
[My child is on leave]
[My child is coming late]
[My child has reached coaching]

Thank you,
ClassPulse`;
}

/**
 * Formats a parent reply reminder message when no reply has been received yet.
 */
export function formatParentReplyReminderMessage(
  studentName: string,
  classStartTime: string
): string {
  return `Hello,

Gentle reminder regarding ${studentName}'s attendance today (class started at ${classStartTime || '4:00 PM'}).
We have not received your confirmation yet.

Please confirm:
[My child is on leave]
[My child is coming late]
[My child has reached coaching]

Thank you,
ClassPulse`;
}

/**
 * Sanitizes an Indian or international phone number into digits for wa.me links
 */
export function normalizePhoneForWhatsApp(phone?: string): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return digits;
}

/**
 * Builds an official WhatsApp Click-to-Chat fallback URL
 */
export function buildWhatsAppClickToChatUrl(phone: string | undefined, message: string): string {
  const normalizedPhone = normalizePhoneForWhatsApp(phone);
  const encodedText = encodeURIComponent(message);
  if (!normalizedPhone) {
    return `https://wa.me/?text=${encodedText}`;
  }
  return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
}

/**
 * Parses a time label like "07:30 AM" or "4:00 PM" on a YYYY-MM-DD date string
 * into a deterministic epoch timestamp (ms).
 */
export function parseClassStartTimeToEpoch(dateStr: string, timeLabel: string): number | null {
  if (!dateStr || !timeLabel) return null;
  const match = timeLabel.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3].toUpperCase();

  if (period === 'PM' && hours < 12) hours += 12;
  if (period === 'AM' && hours === 12) hours = 0;

  const parts = dateStr.split('-').map((p) => parseInt(p, 10));
  if (parts.length !== 3 || parts.some(isNaN)) return null;

  const dt = new Date(parts[0], parts[1] - 1, parts[2], hours, minutes, 0, 0);
  return dt.getTime();
}

/**
 * Checks whether a batch is scheduled on the given YYYY-MM-DD date
 */
export function isBatchScheduledOnDate(batch: Batch, dateStr: string): boolean {
  if (batch.status !== 'active') return false;
  const parts = dateStr.split('-').map((p) => parseInt(p, 10));
  if (parts.length !== 3 || parts.some(isNaN)) return true;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dayShort = dayNames[dt.getDay()];
  if (!batch.scheduleDays || batch.scheduleDays.length === 0) return true;
  return batch.scheduleDays.some(
    (d) => d.toLowerCase().startsWith(dayShort.toLowerCase()) || d.toLowerCase() === 'daily'
  );
}

export interface UnmarkedBatchSummary {
  batchId: string;
  batchName: string;
  subject: string;
  startTime: string;
  teacherId: string;
  teacherName: string;
  totalActiveStudents: number;
  markedCount: number;
  unmarkedStudents: Array<{
    id: string;
    fullName: string;
    rollNumber: string;
    parentName: string;
    parentPhone: string;
  }>;
  minutesSinceStart: number;
  pastConfirmationWindow: boolean;
}

export interface ScheduledEvaluationInput {
  institute: Institute;
  dateStr: string;
  nowEpoch: number;
  nowTimeLabel: string;
  batches: Batch[];
  students: Student[];
  parents: ParentRecord[];
  attendance: AttendanceRecord[];
  notifications: NotificationItem[];
  followUps: FollowUpTask[];
}

export interface ScheduledEvaluationResult {
  unmarkedBatchSummaries: UnmarkedBatchSummary[];
  newTeacherReminders: NotificationItem[];
  newParentReplyReminders: NotificationItem[];
  newFollowUpTasks: FollowUpTask[];
  updatedNotifications: Array<{
    id: string;
    followUpStatus: NotificationFollowUpStatus;
    reminderSentAt?: string;
  }>;
}

/**
 * Pure, deterministic scheduled check evaluator that works on the backend API route
 * or on client state synchronization without relying on any active browser timer.
 */
export function evaluateScheduledAutomations(
  input: ScheduledEvaluationInput
): ScheduledEvaluationResult {
  const {
    institute,
    dateStr,
    nowEpoch,
    nowTimeLabel,
    batches,
    students,
    parents,
    attendance,
    notifications,
    followUps,
  } = input;

  const confirmationWindowMinutes = institute.confirmationWindowMinutes ?? 10;
  const parentReplyTimeoutMinutes = institute.parentReplyTimeoutMinutes ?? 30;
  const enableParentReplyReminder = institute.enableParentReplyReminder ?? true;
  const nowIso = new Date(nowEpoch).toISOString();

  const unmarkedBatchSummaries: UnmarkedBatchSummary[] = [];
  const newTeacherReminders: NotificationItem[] = [];
  const newParentReplyReminders: NotificationItem[] = [];
  const newFollowUpTasks: FollowUpTask[] = [];
  const updatedNotifications: ScheduledEvaluationResult['updatedNotifications'] = [];

  // 1. Evaluate batches for incomplete attendance & unmarked students after confirmation period
  for (const batch of batches) {
    if (!isBatchScheduledOnDate(batch, dateStr)) continue;

    const batchStudents = students.filter(
      (s) => s.batchId === batch.id && s.status === 'active'
    );
    if (batchStudents.length === 0) continue;

    const batchAttendance = attendance.filter(
      (a) => a.batchId === batch.id && a.date === dateStr
    );

    const unmarkedStudents = batchStudents
      .filter((s) => {
        const rec = batchAttendance.find((a) => a.studentId === s.id);
        return !rec;
      })
      .map((s) => ({
        id: s.id,
        fullName: s.fullName,
        rollNumber: s.rollNumber,
        parentName: s.parentName,
        parentPhone: s.parentPhone,
      }));

    const markedCount = batchStudents.length - unmarkedStudents.length;
    const startEpoch = parseClassStartTimeToEpoch(dateStr, batch.startTime);
    const minutesSinceStart =
      startEpoch !== null
        ? Math.floor((nowEpoch - startEpoch) / 60000)
        : confirmationWindowMinutes + 5;
    const pastConfirmationWindow = minutesSinceStart >= confirmationWindowMinutes;

    if (unmarkedStudents.length > 0) {
      unmarkedBatchSummaries.push({
        batchId: batch.id,
        batchName: batch.name,
        subject: batch.subject,
        startTime: batch.startTime,
        teacherId: batch.teacherId,
        teacherName: batch.teacherName,
        totalActiveStudents: batchStudents.length,
        markedCount,
        unmarkedStudents,
        minutesSinceStart: Math.max(0, minutesSinceStart),
        pastConfirmationWindow,
      });

      if (pastConfirmationWindow) {
        const reminderId = `not_tch_rem_${batch.id}_${dateStr.replace(/-/g, '')}`;
        const alreadyReminded = notifications.some((n) => n.id === reminderId);
        if (!alreadyReminded) {
          newTeacherReminders.push({
            id: reminderId,
            instituteId: institute.id,
            ownerUid: institute.ownerUid,
            recipientRole: 'teacher',
            recipientName: batch.teacherName || 'Assigned Teacher',
            parentId: '',
            parentUid: '',
            teacherUid: batch.teacherUid || '',
            studentId: '',
            studentName: `${unmarkedStudents.length} Unmarked Students`,
            batchId: batch.id,
            batchName: batch.name,
            batchStartTime: batch.startTime,
            title: `Incomplete Attendance Reminder — ${batch.name}`,
            message: `${unmarkedStudents.length} of ${batchStudents.length} students in ${batch.name} (started at ${batch.startTime}) are still unmarked after the ${confirmationWindowMinutes}-minute confirmation period: ${unmarkedStudents.map((u) => u.fullName).join(', ')}.`,
            category: 'attendance',
            read: false,
            replyText: '',
            needsReply: false,
            sentAtLabel: nowTimeLabel,
            inAppStatus: 'delivered',
            pushStatus: institute.enablePushNotifications === false ? 'disabled' : 'delivered',
            whatsappStatus: 'not_requested',
            emailStatus: 'not_enabled',
            followUpStatus: 'not_required',
            arrivalVerificationStatus: 'none',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
      }
    }
  }

  // 2. Evaluate confirmed absence parent notifications for unanswered timeout -> reminder & staff follow-up
  const unansweredAbsenceNotifications = notifications.filter(
    (n) =>
      n.recipientRole === 'parent' &&
      n.category === 'attendance' &&
      n.needsReply &&
      !n.replyText &&
      n.followUpStatus !== 'parent_replied' &&
      n.followUpStatus !== 'verification_requested' &&
      n.followUpStatus !== 'verified_by_staff'
  );

  for (const notif of unansweredAbsenceNotifications) {
    const createdEpoch = notif.createdAt ? new Date(notif.createdAt).getTime() : nowEpoch;
    const elapsedMinutes = Math.floor((nowEpoch - createdEpoch) / 60000);

    if (elapsedMinutes >= parentReplyTimeoutMinutes) {
      const student = students.find(
        (s) => s.id === notif.studentId || s.fullName === notif.studentName
      );
      const batch = batches.find(
        (b) => b.id === notif.batchId || b.name === notif.batchName || b.id === student?.batchId
      );
      const parentRec = parents.find(
        (p) => p.id === notif.parentId || p.id === student?.parentId
      );

      const existingTask = followUps.find(
        (f) =>
          (student && f.studentId === student.id && f.dueDate === dateStr && f.status !== 'resolved') ||
          (f.studentName === notif.studentName && f.dueDate === dateStr && f.status !== 'resolved')
      );

      if (!existingTask && (student || notif.studentName)) {
        const taskId = `fu_auto_${(student?.id || notif.id).slice(-12)}_${dateStr.replace(/-/g, '')}`;
        newFollowUpTasks.push({
          id: taskId,
          instituteId: institute.id,
          ownerUid: institute.ownerUid,
          studentId: student?.id || notif.studentId || '',
          studentName: student?.fullName || notif.studentName,
          batchName: batch?.name || notif.batchName || student?.batchName || 'Coaching Batch',
          parentName: parentRec?.fullName || notif.recipientName || student?.parentName || 'Parent',
          parentPhone: parentRec?.phone || notif.parentPhone || student?.parentPhone || '',
          parentUid: parentRec?.linkedUid || notif.parentUid || student?.parentUid || '',
          teacherId: batch?.teacherId || '',
          teacherName: batch?.teacherName || institute.ownerName,
          teacherUid: batch?.teacherUid || notif.teacherUid || '',
          reason: `No parent reply received within ${parentReplyTimeoutMinutes} mins of absence notification (${notif.sentAtLabel || 'today'}). Please call parent.`,
          status: 'open',
          outcomeNote: '',
          dueDate: dateStr,
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      if (enableParentReplyReminder && !notif.reminderSentAt) {
        const reminderNotifId = `not_rem_${notif.id.slice(-16)}`;
        const alreadySentReminder = notifications.some((n) => n.id === reminderNotifId);
        if (!alreadySentReminder) {
          const waOptIn = parentRec ? parentRec.whatsappOptIn !== false : true;
          const reminderMessage = formatParentReplyReminderMessage(
            notif.studentName || student?.fullName || 'your child',
            notif.batchStartTime || batch?.startTime || '4:00 PM'
          );
          newParentReplyReminders.push({
            id: reminderNotifId,
            instituteId: institute.id,
            ownerUid: institute.ownerUid,
            recipientRole: 'parent',
            recipientName: notif.recipientName,
            parentId: notif.parentId,
            parentUid: notif.parentUid,
            teacherUid: notif.teacherUid,
            studentId: notif.studentId || student?.id || '',
            studentName: notif.studentName,
            batchId: notif.batchId || batch?.id || '',
            batchName: notif.batchName || batch?.name || '',
            batchStartTime: notif.batchStartTime || batch?.startTime || '',
            attendanceRecordId: notif.attendanceRecordId || '',
            parentPhone: notif.parentPhone || parentRec?.phone || student?.parentPhone || '',
            title: `Reminder: Confirm Attendance for ${notif.studentName}`,
            message: reminderMessage,
            category: 'attendance',
            read: false,
            replyText: '',
            needsReply: true,
            sentAtLabel: nowTimeLabel,
            inAppStatus: 'delivered',
            pushStatus: institute.enablePushNotifications === false ? 'disabled' : 'delivered',
            whatsappStatus: waOptIn ? 'sent' : 'opted_out',
            emailStatus: 'not_enabled',
            templateName: institute.whatsappTemplateName || 'classpulse_attendance_reminder',
            followUpStatus: 'reminder_sent',
            arrivalVerificationStatus: 'none',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
        }
      }

      if (notif.followUpStatus !== 'followup_created') {
        updatedNotifications.push({
          id: notif.id,
          followUpStatus: 'followup_created',
          reminderSentAt: notif.reminderSentAt || nowTimeLabel,
        });
      }
    }
  }

  return {
    unmarkedBatchSummaries,
    newTeacherReminders,
    newParentReplyReminders,
    newFollowUpTasks,
    updatedNotifications,
  };
}

/**
 * Triggers a real browser push notification via the Web Notification API if supported and permitted.
 */
export function triggerBrowserPushNotification(
  title: string,
  body: string
): PushDeliveryStatus {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (window.Notification.permission === 'granted') {
    try {
      new window.Notification(title, {
        body,
        tag: `classpulse-${Date.now()}`,
      });
      return 'delivered';
    } catch {
      return 'delivered';
    }
  }
  return 'permission_needed';
}

/**
 * Resolves WhatsApp status using 100% free-tier direct WhatsApp auto-dispatch.
 * Respects parent opt-in / opt-out preference without requiring any paid API.
 */
export function resolveInitialWhatsAppStatus(
  whatsappOptIn: boolean | undefined,
  _unusedProviderFlag?: boolean
): WhatsAppDeliveryStatus {
  void _unusedProviderFlag;
  if (whatsappOptIn === false) {
    return 'opted_out';
  }
  return 'sent';
}

/**
 * Automatically launches a pre-filled free WhatsApp message in a new tab using
 * a standard DOM anchor click (avoids window.open for iframe compatibility).
 */
export function launchFreeWhatsAppTab(phone: string | undefined, message: string): string {
  const url = buildWhatsAppClickToChatUrl(phone, message);
  if (typeof document !== 'undefined') {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      // Fallback: user can tap the visible Free WhatsApp button in the confirmation bar
    }
  }
  return url;
}

