export type AppRole = 'owner' | 'teacher' | 'parent';
export type ThemeMode = 'light' | 'dark';
export type AttendanceStatus = 'present' | 'absent' | 'late';
export type LeaveStatus = 'pending' | 'approved' | 'rejected';
export type FollowUpStatus = 'open' | 'contacted' | 'resolved';
export type NotificationCategory = 'attendance' | 'leave' | 'announcement' | 'followup';
export type PreferredChannel = 'whatsapp' | 'sms' | 'app';
export type InvitationStatus = 'pending' | 'claimed' | 'revoked';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  role: AppRole;
  instituteId: string;
  linkedRecordId: string;
  inviteCode: string;
  theme: ThemeMode;
  createdAt?: string;
  updatedAt?: string;
}

export interface Invitation {
  code: string;
  instituteId: string;
  instituteName: string;
  ownerUid: string;
  role: 'teacher' | 'parent';
  recordId: string;
  fullName: string;
  phone: string;
  email: string;
  status: InvitationStatus;
  claimedUid: string;
  createdAt?: string;
  updatedAt?: string;
}

export type ParentReplyOptionKey = 'on_leave' | 'coming_late' | 'reached_coaching' | 'custom';
export type ArrivalVerificationStatus =
  | 'none'
  | 'pending_teacher_confirmation'
  | 'confirmed_present'
  | 'kept_absent';
export type NotificationFollowUpStatus =
  | 'not_required'
  | 'awaiting_reply'
  | 'reminder_sent'
  | 'parent_replied'
  | 'verification_requested'
  | 'verified_by_staff'
  | 'followup_created';
export type WhatsAppDeliveryStatus =
  | 'sent'
  | 'provider_not_connected'
  | 'opted_out'
  | 'not_requested'
  | 'failed';
export type PushDeliveryStatus =
  | 'delivered'
  | 'permission_needed'
  | 'disabled'
  | 'unsupported';

export interface Institute {
  id: string;
  name: string;
  city: string;
  phone: string;
  address: string;
  ownerUid: string;
  ownerName: string;
  academicSession: string;
  notifyOnAbsent: boolean;
  notifyOnLate: boolean;
  dailySummaryTime: string;
  confirmationWindowMinutes?: number;
  parentReplyTimeoutMinutes?: number;
  enableParentReplyReminder?: boolean;
  enablePushNotifications?: boolean;
  whatsappTemplateName?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Batch {
  id: string;
  instituteId: string;
  ownerUid: string;
  name: string;
  subject: string;
  classLevel: string;
  scheduleDays: string[];
  startTime: string;
  endTime: string;
  room: string;
  teacherId: string;
  teacherName: string;
  teacherUid: string;
  status: 'active' | 'paused';
  createdAt?: string;
  updatedAt?: string;
}

export interface Teacher {
  id: string;
  instituteId: string;
  ownerUid: string;
  fullName: string;
  phone: string;
  email: string;
  subjects: string[];
  inviteCode: string;
  linkedUid: string;
  status: 'active' | 'inactive';
  createdAt?: string;
  updatedAt?: string;
}

export interface ParentRecord {
  id: string;
  instituteId: string;
  ownerUid: string;
  fullName: string;
  phone: string;
  email: string;
  relation: string;
  preferredChannel: PreferredChannel;
  inviteCode: string;
  linkedUid: string;
  whatsappOptIn?: boolean;
  secondaryGuardianName?: string;
  secondaryGuardianPhone?: string;
  secondaryGuardianRelation?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Student {
  id: string;
  instituteId: string;
  ownerUid: string;
  fullName: string;
  rollNumber: string;
  classLevel: string;
  batchId: string;
  batchName: string;
  parentId: string;
  parentName: string;
  parentPhone: string;
  parentUid: string;
  teacherUid: string;
  status: 'active' | 'inactive';
  admissionDate?: string;
  secondaryGuardianName?: string;
  secondaryGuardianPhone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AttendanceRecord {
  id: string;
  instituteId: string;
  ownerUid: string;
  date: string; // YYYY-MM-DD
  batchId: string;
  batchName: string;
  studentId: string;
  studentName: string;
  studentRollNumber?: string;
  parentId: string;
  parentUid: string;
  teacherUid: string;
  status: AttendanceStatus;
  arrivalTime: string;
  note: string;
  markedByName: string;
  markedById?: string;
  markedAtTime?: string;
  lastCorrectedBy?: string;
  lastCorrectedById?: string;
  lastCorrectedAt?: string;
  lastCorrectionReason?: string;
  previousStatus?: string;
  correctionCount?: number;
  correctionLog?: string[];
  syncStatus?: 'synced' | 'pending_sync';
  parentNotified: boolean;
  parentReply: string;
  parentReplyTime?: string;
  parentReplyOption?: string;
  parentReportedArrival?: boolean;
  arrivalVerificationStatus?: ArrivalVerificationStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeaveRequest {
  id: string;
  instituteId: string;
  ownerUid: string;
  studentId: string;
  studentName: string;
  batchId: string;
  batchName: string;
  parentId: string;
  parentName: string;
  parentUid: string;
  teacherUid: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: LeaveStatus;
  reviewedByName: string;
  reviewNote: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface NotificationItem {
  id: string;
  instituteId: string;
  ownerUid: string;
  recipientRole: AppRole;
  recipientName: string;
  parentId: string;
  parentUid: string;
  teacherUid: string;
  studentId?: string;
  studentName: string;
  batchId?: string;
  batchName?: string;
  batchStartTime?: string;
  attendanceRecordId?: string;
  parentPhone?: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  replyText: string;
  replyOption?: string;
  repliedAt?: string;
  needsReply: boolean;
  sentAtLabel?: string;
  inAppStatus?: 'delivered' | 'pending';
  pushStatus?: PushDeliveryStatus;
  whatsappStatus?: WhatsAppDeliveryStatus;
  emailStatus?: 'not_enabled' | 'sent';
  templateName?: string;
  followUpStatus?: NotificationFollowUpStatus;
  arrivalVerificationStatus?: ArrivalVerificationStatus;
  reminderSentAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface FollowUpTask {
  id: string;
  instituteId: string;
  ownerUid: string;
  studentId: string;
  studentName: string;
  batchName: string;
  parentName: string;
  parentPhone: string;
  parentUid: string;
  teacherId: string;
  teacherName: string;
  teacherUid: string;
  reason: string;
  status: FollowUpStatus;
  outcomeNote: string;
  dueDate: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface DemoAccountProfile {
  id: string;
  role: AppRole;
  fullName: string;
  phone: string;
  email: string;
  password: string;
  recordId: string;
  inviteCode: string;
  subtitle: string;
}

export interface DemoDataset {
  institute: Institute;
  batches: Batch[];
  teachers: Teacher[];
  parents: ParentRecord[];
  students: Student[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  notifications: NotificationItem[];
  followups: FollowUpTask[];
  invitations: Invitation[];
}
