'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, isFirebaseConfigured, testConnection } from '@/lib/firebase';
import {
  createInstituteDoc,
  createInvitationDoc,
  createSubDoc,
  createUserProfile,
  deleteInvitationDoc,
  deleteSubDoc,
  getInstituteById,
  getInvitationByCode,
  getOwnerInstitute,
  getUserProfile,
  subscribeOwnerInvitations,
  subscribeSubcollection,
  updateInstituteDoc,
  updateInvitationDoc,
  updateSubDoc,
  updateUserProfile,
} from '@/lib/firestore-service';
import { buildDemoDataset, DEMO_ACCOUNTS } from '@/lib/demo-data';
import {
  evaluateScheduledAutomations,
  formatAbsenceParentMessage,
  parseClassStartTimeToEpoch,
  resolveInitialWhatsAppStatus,
  triggerBrowserPushNotification,
  type UnmarkedBatchSummary,
} from '@/lib/notification-engine';
import type {
  AppRole,
  AttendanceRecord,
  AttendanceStatus,
  Batch,
  DemoAccountProfile,
  DemoDataset,
  FollowUpStatus,
  FollowUpTask,
  Institute,
  Invitation,
  LeaveRequest,
  LeaveStatus,
  NotificationCategory,
  NotificationItem,
  ParentRecord,
  ParentReplyOptionKey,
  PreferredChannel,
  Student,
  Teacher,
  ThemeMode,
  ToastMessage,
  UserProfile,
} from '@/lib/types';
import {
  findDuplicateStudent,
  formatIndianPhone,
  generateInviteCode,
  generateNextStudentId,
  generateSafeId,
  getCurrentTimeLabel,
  getTodayISO,
  normalizePhoneDigits,
  phoneToAuthEmail,
  resolveLoginIdentifier,
  sanitizeText,
  SCHEMA_LIMITS,
} from '@/lib/validation';

const DEMO_STORAGE_KEY = 'classpulse_demo_dataset_v4';
const DEMO_MODE_FLAG = 'classpulse_demo_mode_active_v1';
const DEMO_ROLE_KEY = 'classpulse_demo_role_v1';
const THEME_STORAGE_KEY = 'classpulse_theme_v1';
const THEME_CHANGE_EVENT = 'classpulse-theme-change';
const OFFLINE_QUEUE_KEY = 'classpulse_offline_attendance_queue_v1';

function subscribeTheme(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(THEME_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(THEME_CHANGE_EVENT, callback);
  };
}

function getThemeSnapshot(): ThemeMode {
  return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light';
}

function getThemeServerSnapshot(): ThemeMode {
  return 'light';
}

function subscribeNetwork(callback: () => void) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

function getNetworkSnapshot(): boolean {
  return typeof navigator !== 'undefined' ? !navigator.onLine : false;
}

function getNetworkServerSnapshot(): boolean {
  return false;
}

interface AppContextValue {
  // Auth & Mode
  authLoading: boolean;
  dataLoading: boolean;
  firebaseUser: User | null;
  userProfile: UserProfile | null;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  activeRole: AppRole;
  setActiveRole: (role: AppRole) => void;
  activeTeacherId: string;
  setActiveTeacherId: (id: string) => void;
  activeParentId: string;
  setActiveParentId: (id: string) => void;
  demoAccounts: DemoAccountProfile[];
  currentDemoAccount: DemoAccountProfile | null;

  // Theme
  theme: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;

  // Toasts
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], title: string, description?: string) => void;
  dismissToast: (id: string) => void;

  // Auth Actions
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (
    identifier: string,
    password: string
  ) => Promise<{ ok: boolean; role?: AppRole; message?: string }>;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string,
    instituteName?: string,
    city?: string,
    phone?: string
  ) => Promise<{ ok: boolean; message?: string }>;
  claimInvitationAccount: (input: {
    inviteCode: string;
    fullName: string;
    phone: string;
    email?: string;
    password?: string;
    useGoogle?: boolean;
  }) => Promise<{ ok: boolean; role?: AppRole; message?: string }>;
  sendResetEmail: (identifier: string) => Promise<{ ok: boolean; message?: string }>;
  enterDemoMode: (role?: AppRole, recordId?: string) => void;
  resetDemoData: () => void;
  signOutAll: () => Promise<void>;

  // Data
  institute: Institute | null;
  batches: Batch[];
  teachers: Teacher[];
  parents: ParentRecord[];
  students: Student[];
  attendance: AttendanceRecord[];
  leaves: LeaveRequest[];
  notifications: NotificationItem[];
  followups: FollowUpTask[];
  invitations: Invitation[];

  // Institute Setup & Settings
  createInstitute: (input: {
    name: string;
    city: string;
    phone: string;
    address: string;
    ownerName: string;
    academicSession: string;
    loadSampleData: boolean;
  }) => Promise<boolean>;
  updateInstituteSettings: (input: {
    name: string;
    city: string;
    phone: string;
    address: string;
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
  }) => Promise<boolean>;

  // CRUD Actions
  saveStudent: (input: {
    id?: string;
    fullName: string;
    rollNumber: string;
    classLevel: string;
    batchId: string;
    parentId?: string;
    parentName: string;
    parentPhone: string;
    status: 'active' | 'inactive';
    admissionDate?: string;
    secondaryGuardianName?: string;
    secondaryGuardianPhone?: string;
    skipDuplicateCheck?: boolean;
  }) => Promise<boolean>;
  deleteStudent: (studentId: string) => Promise<boolean>;
  transferStudentBatch: (studentId: string, targetBatchId: string) => Promise<boolean>;
  toggleStudentStatus: (studentId: string) => Promise<boolean>;
  importStudentsBulk: (
    rows: Array<{
      fullName: string;
      rollNumber: string;
      classLevel: string;
      batchId: string;
      parentName: string;
      parentPhone: string;
      admissionDate: string;
      status: 'active' | 'inactive';
    }>
  ) => Promise<{ imported: number; skipped: number }>;

  saveParent: (input: {
    id?: string;
    fullName: string;
    phone: string;
    email: string;
    relation: string;
    preferredChannel: PreferredChannel;
    whatsappOptIn?: boolean;
    secondaryGuardianName?: string;
    secondaryGuardianPhone?: string;
    secondaryGuardianRelation?: string;
    linkedStudentIds?: string[];
    regenerateInvite?: boolean;
  }) => Promise<boolean>;
  deleteParent: (parentId: string) => Promise<boolean>;

  saveTeacher: (input: {
    id?: string;
    fullName: string;
    phone: string;
    email: string;
    subjects: string[];
    status: 'active' | 'inactive';
    assignedBatchIds?: string[];
    regenerateInvite?: boolean;
  }) => Promise<boolean>;
  deleteTeacher: (teacherId: string) => Promise<boolean>;

  saveBatch: (input: {
    id?: string;
    name: string;
    subject: string;
    classLevel: string;
    scheduleDays: string[];
    startTime: string;
    endTime: string;
    room: string;
    teacherId: string;
    status: 'active' | 'paused';
  }) => Promise<boolean>;
  deleteBatch: (batchId: string) => Promise<boolean>;

  // Offline Attendance Queue & Sync
  isOffline: boolean;
  simulatedOffline: boolean;
  setSimulatedOffline: (offline: boolean) => void;
  pendingSyncCount: number;
  syncOfflineAttendance: () => Promise<number>;

  saveBatchAttendance: (input: {
    batchId: string;
    date: string;
    markedByName: string;
    markedById?: string;
    correctionReason?: string;
    entries: {
      studentId: string;
      status: AttendanceStatus;
      arrivalTime: string;
      note: string;
    }[];
    notifyParents: boolean;
  }) => Promise<boolean>;
  correctAttendanceRecord: (input: {
    recordId: string;
    newStatus: AttendanceStatus;
    arrivalTime: string;
    note?: string;
    reason: string;
    correctedByName: string;
    correctedById?: string;
  }) => Promise<boolean>;
  replyToAttendance: (
    recordId: string,
    replyText: string,
    replyOption?: ParentReplyOptionKey
  ) => Promise<boolean>;
  verifyParentReportedArrival: (input: {
    attendanceRecordId?: string;
    notificationId?: string;
    decision: 'confirm_present' | 'confirm_late' | 'keep_absent';
    verifiedByName: string;
    verifiedById?: string;
  }) => Promise<boolean>;
  unmarkedBatchSummaries: UnmarkedBatchSummary[];
  runScheduledAutomationCheck: (options?: { silent?: boolean }) => Promise<void>;

  submitLeaveRequest: (input: {
    studentId: string;
    fromDate: string;
    toDate: string;
    reason: string;
  }) => Promise<boolean>;
  reviewLeaveRequest: (
    leaveId: string,
    decision: Exclude<LeaveStatus, 'pending'>,
    reviewedByName: string,
    reviewNote: string
  ) => Promise<boolean>;
  deleteLeaveRequest: (leaveId: string) => Promise<boolean>;

  sendNotification: (input: {
    recipientRole: AppRole;
    recipientName: string;
    parentId?: string;
    studentName?: string;
    title: string;
    message: string;
    category: NotificationCategory;
    needsReply: boolean;
  }) => Promise<boolean>;
  markNotificationRead: (notificationId: string) => Promise<boolean>;
  replyToNotification: (
    notificationId: string,
    replyText: string,
    replyOption?: ParentReplyOptionKey
  ) => Promise<boolean>;
  deleteNotification: (notificationId: string) => Promise<boolean>;

  saveFollowUp: (input: {
    id?: string;
    studentId: string;
    teacherId?: string;
    reason: string;
    status: FollowUpStatus;
    outcomeNote: string;
    dueDate: string;
  }) => Promise<boolean>;
  deleteFollowUp: (followupId: string) => Promise<boolean>;

  updateOwnParentProfile: (input: {
    parentId: string;
    phone: string;
    preferredChannel: PreferredChannel;
    whatsappOptIn?: boolean;
  }) => Promise<boolean>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activeRole, setActiveRoleState] = useState<AppRole>('owner');
  const [activeTeacherId, setActiveTeacherId] = useState<string>('tch_priya');
  const [activeParentId, setActiveParentId] = useState<string>('par_sunita');

  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getThemeServerSnapshot
  );
  const browserOffline = useSyncExternalStore(
    subscribeNetwork,
    getNetworkSnapshot,
    getNetworkServerSnapshot
  );
  const [simulatedOffline, setSimulatedOfflineState] = useState(false);
  const isOffline = browserOffline || simulatedOffline;

  const [pendingSyncRecords, setPendingSyncRecords] = useState<AttendanceRecord[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? (JSON.parse(raw) as AttendanceRecord[]) : [];
    } catch {
      return [];
    }
  });

  const persistPendingQueue = useCallback((nextQueue: AttendanceRecord[]) => {
    setPendingSyncRecords(nextQueue);
    if (typeof window !== 'undefined') {
      if (nextQueue.length === 0) {
        localStorage.removeItem(OFFLINE_QUEUE_KEY);
      } else {
        localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(nextQueue));
      }
    }
  }, []);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [institute, setInstitute] = useState<Institute | null>(null);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [parents, setParents] = useState<ParentRecord[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [followups, setFollowups] = useState<FollowUpTask[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);

  const addToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = generateSafeId('toast');
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const setActiveRole = useCallback(
    (role: AppRole) => {
      // If authenticated with a real Firebase user, lock role to userProfile.role unless owner
      if (!isDemoMode && userProfile && userProfile.role !== 'owner' && userProfile.role !== role) {
        addToast(
          'error',
          'Access restricted',
          `Your account is registered as a ${userProfile.role}. You cannot switch to ${role} view.`
        );
        return;
      }
      setActiveRoleState(role);
      if (typeof window !== 'undefined' && isDemoMode) {
        localStorage.setItem(DEMO_ROLE_KEY, role);
      }
    },
    [isDemoMode, userProfile, addToast]
  );

  // Sync theme class to documentElement
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      if (typeof window !== 'undefined') {
        localStorage.setItem(THEME_STORAGE_KEY, mode);
        document.documentElement.classList.toggle('dark', mode === 'dark');
        window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
      }
      if (firebaseUser && !isDemoMode && userProfile) {
        updateUserProfile(firebaseUser.uid, { theme: mode }).catch(() => {});
      }
    },
    [firebaseUser, isDemoMode, userProfile]
  );

  const toggleTheme = useCallback(() => {
    setThemeMode(theme === 'light' ? 'dark' : 'light');
  }, [theme, setThemeMode]);

  // Persist demo state helper
  const persistDemo = useCallback((next: DemoDataset) => {
    setInstitute(next.institute);
    setBatches(next.batches);
    setTeachers(next.teachers);
    setParents(next.parents);
    setStudents(next.students);
    setAttendance(next.attendance);
    setLeaves(next.leaves);
    setNotifications(next.notifications);
    setFollowups(next.followups);
    setInvitations(next.invitations || []);
    if (typeof window !== 'undefined') {
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
    }
  }, []);

  const loadDemoFromStorage = useCallback(() => {
    if (typeof window !== 'undefined') {
      const savedRole = localStorage.getItem(DEMO_ROLE_KEY) as AppRole | null;
      if (savedRole && ['owner', 'teacher', 'parent'].includes(savedRole)) {
        setActiveRoleState(savedRole);
      }
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as DemoDataset;
          if (parsed?.institute?.id && Array.isArray(parsed.invitations)) {
            setInstitute(parsed.institute);
            setBatches(parsed.batches || []);
            setTeachers(parsed.teachers || []);
            setParents(parsed.parents || []);
            setStudents(parsed.students || []);
            setAttendance(parsed.attendance || []);
            setLeaves(parsed.leaves || []);
            setNotifications(parsed.notifications || []);
            setFollowups(parsed.followups || []);
            setInvitations(parsed.invitations || []);
            if (parsed.teachers?.[0]?.id) setActiveTeacherId(parsed.teachers[0].id);
            if (parsed.parents?.[0]?.id) setActiveParentId(parsed.parents[0].id);
            return;
          }
        } catch {
          // fall through to fresh demo dataset
        }
      }
    }
    const fresh = buildDemoDataset();
    persistDemo(fresh);
    setActiveTeacherId(fresh.teachers[0].id);
    setActiveParentId(fresh.parents[0].id);
  }, [persistDemo]);

  // Connection test on startup + Firebase Auth observer
  useEffect(() => {
    if (isFirebaseConfigured) {
      testConnection();
    }

    const savedDemo = typeof window !== 'undefined' && localStorage.getItem(DEMO_MODE_FLAG) === 'true';

    if (!isFirebaseConfigured || !auth) {
      let active = true;
      Promise.resolve().then(() => {
        if (!active) return;
        if (savedDemo) {
          setIsDemoMode(true);
          loadDemoFromStorage();
        }
        setAuthLoading(false);
      });
      return () => {
        active = false;
      };
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setIsDemoMode(false);
        if (typeof window !== 'undefined') {
          localStorage.removeItem(DEMO_MODE_FLAG);
        }
        setFirebaseUser(user);
        setDataLoading(true);
        try {
          let profile = await getUserProfile(user.uid);
          if (!profile) {
            // Check if there is a pending invitation claim stored before auth completed
            const pendingClaimRaw =
              typeof window !== 'undefined' ? localStorage.getItem('classpulse_pending_claim') : null;
            if (pendingClaimRaw) {
              try {
                const claim = JSON.parse(pendingClaimRaw) as {
                  inviteCode: string;
                  fullName: string;
                  phone: string;
                };
                const inv = await getInvitationByCode(claim.inviteCode);
                if (inv && inv.status === 'pending') {
                  const claimedProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
                    uid: user.uid,
                    fullName: sanitizeText(claim.fullName || inv.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
                    email: sanitizeText(user.email || inv.email || 'user@classpulse.app', SCHEMA_LIMITS.EMAIL_MAX),
                    phone: sanitizeText(claim.phone || inv.phone, SCHEMA_LIMITS.PHONE_MAX),
                    role: inv.role,
                    instituteId: inv.instituteId,
                    linkedRecordId: inv.recordId,
                    inviteCode: inv.code,
                    theme: 'light',
                  };
                  await createUserProfile(claimedProfile);
                  await updateInvitationDoc(inv.code, {
                    status: 'claimed',
                    claimedUid: user.uid,
                  });
                  await updateSubDoc(
                    inv.instituteId,
                    inv.role === 'teacher' ? 'teachers' : 'parents',
                    inv.recordId,
                    { linkedUid: user.uid }
                  );
                  profile = { ...claimedProfile };
                }
              } catch (claimErr) {
                console.error('Pending claim error:', claimErr);
              } finally {
                localStorage.removeItem('classpulse_pending_claim');
              }
            }
          }

          if (!profile) {
            const newProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
              uid: user.uid,
              fullName: sanitizeText(
                user.displayName || user.email?.split('@')[0] || 'Coaching Owner',
                SCHEMA_LIMITS.FULL_NAME_MAX
              ),
              email: sanitizeText(user.email || 'user@classpulse.app', SCHEMA_LIMITS.EMAIL_MAX),
              phone: sanitizeText(user.phoneNumber || '', SCHEMA_LIMITS.PHONE_MAX),
              role: 'owner',
              instituteId: '',
              linkedRecordId: '',
              inviteCode: '',
              theme: 'light',
            };
            await createUserProfile(newProfile);
            profile = { ...newProfile };
          }

          setUserProfile(profile);
          setActiveRoleState(profile.role);
          if (profile.role === 'teacher' && profile.linkedRecordId) {
            setActiveTeacherId(profile.linkedRecordId);
          }
          if (profile.role === 'parent' && profile.linkedRecordId) {
            setActiveParentId(profile.linkedRecordId);
          }

          if (profile?.theme && typeof window !== 'undefined') {
            localStorage.setItem(THEME_STORAGE_KEY, profile.theme);
            document.documentElement.classList.toggle('dark', profile.theme === 'dark');
            window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
          }

          let inst: Institute | null = null;
          if (profile?.instituteId) {
            inst = await getInstituteById(profile.instituteId);
          }
          if (!inst && profile.role === 'owner') {
            inst = await getOwnerInstitute(user.uid);
            if (inst && !profile.instituteId) {
              await updateUserProfile(user.uid, { instituteId: inst.id });
              setUserProfile({ ...profile, instituteId: inst.id });
            }
          }
          setInstitute(inst);
        } catch (err) {
          console.error('Failed to load user workspace:', err);
        } finally {
          setDataLoading(false);
          setAuthLoading(false);
        }
      } else {
        setFirebaseUser(null);
        setUserProfile(null);
        if (savedDemo) {
          setIsDemoMode(true);
          loadDemoFromStorage();
        } else {
          setInstitute(null);
          setBatches([]);
          setTeachers([]);
          setParents([]);
          setStudents([]);
          setAttendance([]);
          setLeaves([]);
          setNotifications([]);
          setFollowups([]);
          setInvitations([]);
        }
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, [loadDemoFromStorage]);

  // Attach Role-Scoped Firestore real-time listeners when authenticated and institute exists
  useEffect(() => {
    if (isDemoMode || !firebaseUser || !institute?.id || !userProfile) return;

    const instId = institute.id;
    const ownerUid = institute.ownerUid;
    const role = userProfile.role;
    const uid = firebaseUser.uid;

    if (role === 'teacher') {
      const teacherFilter = { field: 'teacherUid' as const, value: uid };
      const unsubs = [
        subscribeSubcollection<Teacher>(
          instId,
          'teachers',
          ownerUid,
          (list) => {
            setTeachers(list);
            if (list[0]?.id) setActiveTeacherId(list[0].id);
          },
          { field: 'linkedUid', value: uid }
        ),
        subscribeSubcollection<Batch>(instId, 'batches', ownerUid, setBatches, teacherFilter),
        subscribeSubcollection<Student>(instId, 'students', ownerUid, setStudents, teacherFilter),
        subscribeSubcollection<AttendanceRecord>(instId, 'attendance', ownerUid, setAttendance, teacherFilter),
        subscribeSubcollection<LeaveRequest>(instId, 'leaves', ownerUid, setLeaves, teacherFilter),
        subscribeSubcollection<NotificationItem>(
          instId,
          'notifications',
          ownerUid,
          setNotifications,
          teacherFilter
        ),
        subscribeSubcollection<FollowUpTask>(instId, 'followups', ownerUid, setFollowups, teacherFilter),
      ];
      return () => {
        unsubs.forEach((u) => u());
      };
    }

    if (role === 'parent') {
      const parentFilter = { field: 'parentUid' as const, value: uid };
      const unsubs = [
        subscribeSubcollection<ParentRecord>(
          instId,
          'parents',
          ownerUid,
          (list) => {
            setParents(list);
            if (list[0]?.id) setActiveParentId(list[0].id);
          },
          { field: 'linkedUid', value: uid }
        ),
        subscribeSubcollection<Student>(instId, 'students', ownerUid, setStudents, parentFilter),
        subscribeSubcollection<AttendanceRecord>(instId, 'attendance', ownerUid, setAttendance, parentFilter),
        subscribeSubcollection<LeaveRequest>(instId, 'leaves', ownerUid, setLeaves, parentFilter),
        subscribeSubcollection<NotificationItem>(
          instId,
          'notifications',
          ownerUid,
          setNotifications,
          parentFilter
        ),
      ];
      return () => {
        unsubs.forEach((u) => u());
      };
    }

    // Owner subscriptions
    const unsubs = [
      subscribeSubcollection<Batch>(instId, 'batches', ownerUid, setBatches),
      subscribeSubcollection<Teacher>(instId, 'teachers', ownerUid, (list) => {
        setTeachers(list);
        setActiveTeacherId((prev) => (list.some((t) => t.id === prev) ? prev : list[0]?.id || ''));
      }),
      subscribeSubcollection<ParentRecord>(instId, 'parents', ownerUid, (list) => {
        setParents(list);
        setActiveParentId((prev) => (list.some((p) => p.id === prev) ? prev : list[0]?.id || ''));
      }),
      subscribeSubcollection<Student>(instId, 'students', ownerUid, setStudents),
      subscribeSubcollection<AttendanceRecord>(instId, 'attendance', ownerUid, setAttendance),
      subscribeSubcollection<LeaveRequest>(instId, 'leaves', ownerUid, setLeaves),
      subscribeSubcollection<NotificationItem>(instId, 'notifications', ownerUid, setNotifications),
      subscribeSubcollection<FollowUpTask>(instId, 'followups', ownerUid, setFollowups),
      subscribeOwnerInvitations(ownerUid, setInvitations),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [isDemoMode, firebaseUser, institute?.id, institute?.ownerUid, userProfile]);

  const enterDemoMode = useCallback(
    (role: AppRole = 'owner', recordId?: string) => {
      setIsDemoMode(true);
      setActiveRoleState(role);
      if (typeof window !== 'undefined') {
        localStorage.setItem(DEMO_MODE_FLAG, 'true');
        localStorage.setItem(DEMO_ROLE_KEY, role);
      }
      loadDemoFromStorage();
      if (role === 'teacher') {
        setActiveTeacherId(recordId || 'tch_priya');
      } else if (role === 'parent') {
        setActiveParentId(recordId || 'par_sunita');
      }
      const matchedAccount = DEMO_ACCOUNTS.find((a) => a.role === role);
      addToast(
        'info',
        `Demo Account: ${matchedAccount?.fullName || role}`,
        matchedAccount ? matchedAccount.subtitle : 'Sample data stays on this device.'
      );
    },
    [loadDemoFromStorage, addToast]
  );

  // Auth Actions
  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth) {
      addToast('error', 'Firebase is not configured', 'You can explore all features in Demo Mode.');
      return false;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      addToast('success', 'Signed in with Google', 'Welcome to ClassPulse.');
      return true;
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/popup-closed-by-user') {
        addToast('info', 'Sign-in cancelled', 'Popup was closed before finishing sign-in.');
      } else {
        addToast('error', 'Could not sign in with Google', 'Please allow popups or try again.');
      }
      return false;
    }
  }, [addToast]);

  const signInWithEmail = useCallback(
    async (identifier: string, password: string) => {
      const trimmed = identifier.trim();
      const inputDigits = normalizePhoneDigits(trimmed);

      // Check if user entered one of the 3 official Demo Account credentials
      const matchedDemo = DEMO_ACCOUNTS.find((acc) => {
        const emailMatch = acc.email.toLowerCase() === trimmed.toLowerCase();
        const phoneMatch =
          inputDigits.length >= 10 &&
          normalizePhoneDigits(acc.phone).slice(-10) === inputDigits.slice(-10);
        return (emailMatch || phoneMatch) && password === acc.password;
      });

      if (matchedDemo) {
        enterDemoMode(matchedDemo.role, matchedDemo.recordId);
        return { ok: true, role: matchedDemo.role };
      }

      if (!isFirebaseConfigured || !auth) {
        return {
          ok: false,
          message:
            'Firebase is not configured. Use the Demo Account credentials (e.g. +91 98220 41208 / demo123) to test all roles.',
        };
      }

      const resolved = resolveLoginIdentifier(trimmed);
      if (!resolved.isValid) {
        return {
          ok: false,
          message: 'Please enter a valid 10-digit mobile number or email address.',
        };
      }

      try {
        const cred = await signInWithEmailAndPassword(auth, resolved.authEmail, password);
        const profile = await getUserProfile(cred.user.uid);
        const role = profile?.role || 'owner';
        addToast('success', 'Signed in', 'Welcome back to ClassPulse.');
        return { ok: true, role };
      } catch (error: unknown) {
        const code = (error as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            message:
              'Email/mobile & password sign-in is not turned on in your Firebase console yet. Use "Continue with Google" or test with the 3 Demo Role Accounts below.',
          };
        }
        if (
          code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password' ||
          code === 'auth/user-not-found'
        ) {
          return {
            ok: false,
            message: 'Incorrect mobile number, email, or password. Please check and try again.',
          };
        }
        return {
          ok: false,
          message: 'Could not sign in right now. Please try "Continue with Google" or a Demo Account.',
        };
      }
    },
    [addToast, enterDemoMode]
  );

  const signUpWithEmail = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      instituteName?: string,
      city?: string,
      phone?: string
    ) => {
      if (!instituteName?.trim() || !city?.trim() || !phone?.trim()) {
        return {
          ok: false,
          message:
            'Owner registration requires your coaching institute name, city, and mobile number.',
        };
      }
      if (!isFirebaseConfigured || !auth) {
        return {
          ok: false,
          message: 'Firebase is not configured. Use Demo Mode to explore the app.',
        };
      }
      try {
        const authEmail = email.trim() ? email.trim().toLowerCase() : phoneToAuthEmail(phone);
        const cred = await createUserWithEmailAndPassword(auth, authEmail, password);
        await updateProfile(cred.user, {
          displayName: sanitizeText(fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
        });
        localStorage.setItem(
          'classpulse_pending_institute',
          JSON.stringify({ name: instituteName, city, phone, ownerName: fullName })
        );
        addToast('success', 'Coaching owner account created', 'Welcome to ClassPulse.');
        return { ok: true };
      } catch (error: unknown) {
        const code = (error as { code?: string })?.code || '';
        if (code === 'auth/operation-not-allowed') {
          return {
            ok: false,
            message:
              'Email & password sign-up is not enabled in Firebase Console yet. Click "Continue with Google" to create your coaching account immediately.',
          };
        }
        if (code === 'auth/email-already-in-use') {
          return {
            ok: false,
            message: 'An account with this email or mobile number already exists. Please log in instead.',
          };
        }
        return { ok: false, message: 'Could not create account. Please try "Continue with Google".' };
      }
    },
    [addToast]
  );

  const claimInvitationAccount = useCallback(
    async (input: {
      inviteCode: string;
      fullName: string;
      phone: string;
      email?: string;
      password?: string;
      useGoogle?: boolean;
    }): Promise<{ ok: boolean; role?: AppRole; message?: string }> => {
      const code = input.inviteCode.trim().toUpperCase();
      const inputDigits = normalizePhoneDigits(input.phone).slice(-10);

      if (!code || code.length < SCHEMA_LIMITS.INVITE_CODE_MIN) {
        return { ok: false, message: 'Please enter a valid invitation code (for example, TCH-PRIYA1).' };
      }
      if (inputDigits.length < 10) {
        return { ok: false, message: 'Please enter the 10-digit mobile number registered with your coaching.' };
      }

      // First check if this is a Demo Mode invitation code
      const demoDataset = buildDemoDataset();
      const storedDemoRaw =
        typeof window !== 'undefined' ? localStorage.getItem(DEMO_STORAGE_KEY) : null;
      const activeDemoData: DemoDataset = storedDemoRaw
        ? (JSON.parse(storedDemoRaw) as DemoDataset)
        : demoDataset;

      const demoInvite = (activeDemoData.invitations || demoDataset.invitations).find(
        (inv) => inv.code.toUpperCase() === code
      );

      if (demoInvite) {
        const invDigits = normalizePhoneDigits(demoInvite.phone).slice(-10);
        if (invDigits && invDigits !== inputDigits) {
          return {
            ok: false,
            message: `This invitation code belongs to a different mobile number ending in ${invDigits.slice(-4)}.`,
          };
        }
        enterDemoMode(demoInvite.role, demoInvite.recordId);
        addToast(
          'success',
          `${demoInvite.role === 'teacher' ? 'Teacher' : 'Parent'} account activated`,
          `Signed in as ${demoInvite.fullName} (${demoInvite.instituteName}).`
        );
        return { ok: true, role: demoInvite.role };
      }

      if (!isFirebaseConfigured || !auth) {
        return {
          ok: false,
          message:
            'Invitation code not found in Demo Mode. Try TCH-PRIYA1 (Teacher) or PAR-SUNITA (Parent).',
        };
      }

      try {
        // Authenticate user first so Firestore rules allow reading `/invitations/{code}`
        let user = auth.currentUser;
        if (!user) {
          if (input.useGoogle) {
            localStorage.setItem(
              'classpulse_pending_claim',
              JSON.stringify({
                inviteCode: code,
                fullName: input.fullName,
                phone: input.phone,
              })
            );
            const res = await signInWithPopup(auth, googleProvider);
            user = res.user;
          } else {
            if (!input.password || input.password.length < 6) {
              return { ok: false, message: 'Please choose a password with at least 6 characters.' };
            }
            const authEmail = input.email?.trim()
              ? input.email.trim().toLowerCase()
              : phoneToAuthEmail(input.phone);
            const res = await createUserWithEmailAndPassword(auth, authEmail, input.password);
            user = res.user;
            await updateProfile(user, {
              displayName: sanitizeText(input.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
            });
          }
        }

        const inv = await getInvitationByCode(code);
        if (!inv) {
          return {
            ok: false,
            message: 'No invitation found with this code. Please check with your coaching owner.',
          };
        }
        if (inv.status !== 'pending' && inv.claimedUid !== user.uid) {
          return {
            ok: false,
            message: 'This invitation code has already been used.',
          };
        }

        const invDigits = normalizePhoneDigits(inv.phone).slice(-10);
        if (invDigits && invDigits !== inputDigits) {
          return {
            ok: false,
            message: `Mobile number does not match the number invited by ${inv.instituteName}.`,
          };
        }

        const claimedProfile: Omit<UserProfile, 'createdAt' | 'updatedAt'> = {
          uid: user.uid,
          fullName: sanitizeText(input.fullName || inv.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
          email: sanitizeText(
            input.email?.trim() || user.email || inv.email || phoneToAuthEmail(input.phone),
            SCHEMA_LIMITS.EMAIL_MAX
          ),
          phone: sanitizeText(input.phone || inv.phone, SCHEMA_LIMITS.PHONE_MAX),
          role: inv.role,
          instituteId: inv.instituteId,
          linkedRecordId: inv.recordId,
          inviteCode: inv.code,
          theme: 'light',
        };

        await createUserProfile(claimedProfile);
        await updateInvitationDoc(inv.code, {
          status: 'claimed',
          claimedUid: user.uid,
        });

        // Link teacher or parent record
        if (inv.role === 'teacher') {
          await updateSubDoc(inv.instituteId, 'teachers', inv.recordId, {
            linkedUid: user.uid,
          });
        } else if (inv.role === 'parent') {
          await updateSubDoc(inv.instituteId, 'parents', inv.recordId, {
            linkedUid: user.uid,
          });
        }

        setUserProfile({ ...claimedProfile });
        setActiveRoleState(inv.role);
        if (inv.role === 'teacher') setActiveTeacherId(inv.recordId);
        if (inv.role === 'parent') setActiveParentId(inv.recordId);
        const inst = await getInstituteById(inv.instituteId);
        setInstitute(inst);

        addToast(
          'success',
          'Account linked to coaching',
          `Welcome to ${inv.instituteName}, ${claimedProfile.fullName}.`
        );
        return { ok: true, role: inv.role };
      } catch (error: unknown) {
        const errCode = (error as { code?: string })?.code || '';
        if (errCode === 'auth/email-already-in-use') {
          return {
            ok: false,
            message: 'An account with this mobile number or email already exists. Please log in instead.',
          };
        }
        if (errCode === 'auth/operation-not-allowed') {
          return {
            ok: false,
            message:
              'Password sign-up is not enabled in Firebase Console yet. Use "Claim with Google" or test with Demo Codes TCH-PRIYA1 / PAR-SUNITA.',
          };
        }
        return {
          ok: false,
          message: 'Could not claim invitation right now. Please verify your invite code and try again.',
        };
      }
    },
    [enterDemoMode, addToast]
  );

  const sendResetEmail = useCallback(async (identifier: string) => {
    const resolved = resolveLoginIdentifier(identifier);
    if (!resolved.isValid) {
      return {
        ok: false,
        message: 'Please enter a valid email address or 10-digit mobile number.',
      };
    }
    if (!isFirebaseConfigured || !auth) {
      return {
        ok: false,
        message: 'Password reset requires Firebase Authentication. You can explore the app in Demo Mode.',
      };
    }
    try {
      await sendPasswordResetEmail(auth, resolved.authEmail);
      return {
        ok: true,
        message: `If an account exists for ${identifier.trim()}, a password reset instruction has been sent.`,
      };
    } catch (error: unknown) {
      const code = (error as { code?: string })?.code || '';
      if (code === 'auth/operation-not-allowed') {
        return {
          ok: false,
          message:
            'Email/Password sign-in is not enabled in Firebase yet. If you signed up with Google, log in using "Continue with Google".',
        };
      }
      return { ok: false, message: 'Please check the email address or mobile number and try again.' };
    }
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = buildDemoDataset();
    persistDemo(fresh);
    setActiveTeacherId(fresh.teachers[0].id);
    setActiveParentId(fresh.parents[0].id);
    addToast('success', 'Demo data reset', 'Sample coaching institute data has been restored.');
  }, [persistDemo, addToast]);

  const signOutAll = useCallback(async () => {
    if (isDemoMode) {
      setIsDemoMode(false);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(DEMO_MODE_FLAG);
        localStorage.removeItem(DEMO_ROLE_KEY);
      }
      setInstitute(null);
      setBatches([]);
      setTeachers([]);
      setParents([]);
      setStudents([]);
      setAttendance([]);
      setLeaves([]);
      setNotifications([]);
      setFollowups([]);
      setInvitations([]);
      addToast('info', 'Signed out of Demo Account');
      return;
    }
    if (auth) {
      await firebaseSignOut(auth);
      addToast('info', 'Signed out', 'See you soon.');
    }
  }, [isDemoMode, addToast]);

  // Helper to update Demo Dataset cleanly
  const updateDemo = useCallback(
    (updater: (current: DemoDataset) => DemoDataset) => {
      if (!institute) return;
      const current: DemoDataset = {
        institute,
        batches,
        teachers,
        parents,
        students,
        attendance,
        leaves,
        notifications,
        followups,
        invitations,
      };
      persistDemo(updater(current));
    },
    [
      institute,
      batches,
      teachers,
      parents,
      students,
      attendance,
      leaves,
      notifications,
      followups,
      invitations,
      persistDemo,
    ]
  );

  // Create Coaching Institute (Live Firebase)
  const createInstitute = useCallback(
    async (input: {
      name: string;
      city: string;
      phone: string;
      address: string;
      ownerName: string;
      academicSession: string;
      loadSampleData: boolean;
    }) => {
      if (isDemoMode) return false;
      if (!firebaseUser) {
        addToast('error', 'Please sign in first');
        return false;
      }

      const instituteId = generateSafeId('inst');
      const instDoc: Omit<Institute, 'createdAt' | 'updatedAt'> = {
        id: instituteId,
        name: sanitizeText(input.name, SCHEMA_LIMITS.INSTITUTE_NAME_MAX),
        city: sanitizeText(input.city, SCHEMA_LIMITS.CITY_MAX),
        phone: sanitizeText(input.phone, SCHEMA_LIMITS.PHONE_MAX),
        address: sanitizeText(input.address, SCHEMA_LIMITS.ADDRESS_MAX),
        ownerUid: firebaseUser.uid,
        ownerName: sanitizeText(input.ownerName, SCHEMA_LIMITS.FULL_NAME_MAX),
        academicSession: sanitizeText(input.academicSession || '2026–27', SCHEMA_LIMITS.SESSION_MAX),
        notifyOnAbsent: true,
        notifyOnLate: true,
        dailySummaryTime: '07:30 PM',
      };

      try {
        await createInstituteDoc(instDoc);
        if (userProfile) {
          await updateUserProfile(firebaseUser.uid, {
            instituteId,
            fullName: instDoc.ownerName,
            phone: instDoc.phone,
          });
        } else {
          await createUserProfile({
            uid: firebaseUser.uid,
            fullName: instDoc.ownerName,
            email: sanitizeText(firebaseUser.email || 'user@classpulse.app', SCHEMA_LIMITS.EMAIL_MAX),
            phone: instDoc.phone,
            role: 'owner',
            instituteId,
            linkedRecordId: '',
            inviteCode: '',
            theme,
          });
        }

        if (input.loadSampleData) {
          const starter = buildDemoDataset(firebaseUser.uid, instituteId);
          await Promise.all([
            ...starter.teachers.map((t) =>
              createSubDoc<Teacher>(instituteId, 'teachers', { ...t, linkedUid: '' })
            ),
            ...starter.parents.map((p) =>
              createSubDoc<ParentRecord>(instituteId, 'parents', { ...p, linkedUid: '' })
            ),
            ...starter.batches.map((b) =>
              createSubDoc<Batch>(instituteId, 'batches', { ...b, teacherUid: '' })
            ),
            ...starter.students.map((s) =>
              createSubDoc<Student>(instituteId, 'students', { ...s, parentUid: '', teacherUid: '' })
            ),
            ...starter.attendance.map((a) =>
              createSubDoc<AttendanceRecord>(instituteId, 'attendance', { ...a, parentUid: '', teacherUid: '' })
            ),
            ...starter.leaves.map((l) =>
              createSubDoc<LeaveRequest>(instituteId, 'leaves', { ...l, parentUid: '', teacherUid: '' })
            ),
            ...starter.notifications.map((n) =>
              createSubDoc<NotificationItem>(instituteId, 'notifications', { ...n, parentUid: '', teacherUid: '' })
            ),
            ...starter.followups.map((f) =>
              createSubDoc<FollowUpTask>(instituteId, 'followups', { ...f, parentUid: '', teacherUid: '' })
            ),
            ...starter.invitations.map((inv) =>
              createInvitationDoc({
                ...inv,
                instituteName: instDoc.name,
                status: 'pending',
                claimedUid: '',
              })
            ),
          ]);
        }

        setInstitute({ ...instDoc, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
        setUserProfile((prev) => (prev ? { ...prev, instituteId, fullName: instDoc.ownerName } : prev));
        addToast('success', 'Coaching institute ready', `${instDoc.name} has been saved.`);
        return true;
      } catch (err) {
        console.error(err);
        addToast('error', 'Could not create institute', 'Please check your details and try again.');
        return false;
      }
    },
    [isDemoMode, firebaseUser, userProfile, theme, addToast]
  );

  const updateInstituteSettings = useCallback(
    async (input: {
      name: string;
      city: string;
      phone: string;
      address: string;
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
    }) => {
      if (!institute) return false;
      const sanitized = {
        name: sanitizeText(input.name, SCHEMA_LIMITS.INSTITUTE_NAME_MAX),
        city: sanitizeText(input.city, SCHEMA_LIMITS.CITY_MAX),
        phone: sanitizeText(input.phone, SCHEMA_LIMITS.PHONE_MAX),
        address: sanitizeText(input.address, SCHEMA_LIMITS.ADDRESS_MAX),
        ownerName: sanitizeText(input.ownerName, SCHEMA_LIMITS.FULL_NAME_MAX),
        academicSession: sanitizeText(input.academicSession, SCHEMA_LIMITS.SESSION_MAX),
        notifyOnAbsent: input.notifyOnAbsent,
        notifyOnLate: input.notifyOnLate,
        dailySummaryTime: sanitizeText(input.dailySummaryTime, 10),
        confirmationWindowMinutes: Math.min(
          120,
          Math.max(1, Number(input.confirmationWindowMinutes ?? institute.confirmationWindowMinutes ?? 10))
        ),
        parentReplyTimeoutMinutes: Math.min(
          240,
          Math.max(5, Number(input.parentReplyTimeoutMinutes ?? institute.parentReplyTimeoutMinutes ?? 30))
        ),
        enableParentReplyReminder:
          input.enableParentReplyReminder ?? institute.enableParentReplyReminder ?? true,
        enablePushNotifications:
          input.enablePushNotifications ?? institute.enablePushNotifications ?? true,
        whatsappTemplateName: sanitizeText(
          input.whatsappTemplateName ?? institute.whatsappTemplateName ?? 'classpulse_attendance_alert',
          80
        ),
      };

      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          institute: { ...cur.institute, ...sanitized, updatedAt: new Date().toISOString() },
        }));
        addToast('success', 'Settings saved', 'Updated in Demo Mode.');
        return true;
      }

      try {
        await updateInstituteDoc(institute.id, sanitized);
        setInstitute((prev) => (prev ? { ...prev, ...sanitized } : prev));
        addToast('success', 'Settings saved', 'Coaching institute settings updated.');
        return true;
      } catch {
        addToast('error', 'Could not save settings', 'Please try again.');
        return false;
      }
    },
    [institute, isDemoMode, updateDemo, addToast]
  );

  // Students CRUD
  const saveStudent = useCallback(
    async (input: {
      id?: string;
      fullName: string;
      rollNumber: string;
      classLevel: string;
      batchId: string;
      parentId?: string;
      parentName: string;
      parentPhone: string;
      status: 'active' | 'inactive';
      admissionDate?: string;
      secondaryGuardianName?: string;
      secondaryGuardianPhone?: string;
      skipDuplicateCheck?: boolean;
    }) => {
      if (!institute) return false;

      const autoRoll =
        input.rollNumber.trim() ||
        generateNextStudentId(
          students.map((s) => s.rollNumber),
          institute.name
        );

      // Duplicate student prevention
      if (!input.skipDuplicateCheck) {
        const dup = findDuplicateStudent(students, {
          id: input.id,
          fullName: input.fullName,
          rollNumber: autoRoll,
          parentPhone: input.parentPhone,
        });
        if (dup.isDuplicate) {
          addToast('error', 'Duplicate student prevented', dup.reason);
          return false;
        }
      }

      const batch = batches.find((b) => b.id === input.batchId);
      const formattedPhone = formatIndianPhone(input.parentPhone);
      const phone10 = normalizePhoneDigits(formattedPhone).slice(-10);

      // Match existing parent by ID or 10-digit mobile number so one parent links to multiple children
      let linkedParent = parents.find((p) => p.id === input.parentId);
      if (!linkedParent && phone10.length === 10) {
        linkedParent = parents.find((p) => normalizePhoneDigits(p.phone).slice(-10) === phone10);
      }

      let newParentRecord: Omit<ParentRecord, 'createdAt' | 'updatedAt'> | null = null;
      let newParentInvite: Omit<Invitation, 'createdAt' | 'updatedAt'> | null = null;

      if (!linkedParent && input.parentName.trim() && phone10.length >= 10) {
        const newParId = generateSafeId('par');
        const invCode = generateInviteCode('parent');
        newParentRecord = {
          id: newParId,
          instituteId: institute.id,
          ownerUid: institute.ownerUid,
          fullName: sanitizeText(input.parentName, SCHEMA_LIMITS.FULL_NAME_MAX),
          phone: sanitizeText(formattedPhone, SCHEMA_LIMITS.PHONE_MAX),
          email: '',
          relation: 'Parent',
          preferredChannel: 'whatsapp',
          inviteCode: invCode,
          linkedUid: '',
          secondaryGuardianName: sanitizeText(input.secondaryGuardianName || '', SCHEMA_LIMITS.FULL_NAME_MAX),
          secondaryGuardianPhone: sanitizeText(
            input.secondaryGuardianPhone ? formatIndianPhone(input.secondaryGuardianPhone) : '',
            SCHEMA_LIMITS.PHONE_MAX
          ),
          secondaryGuardianRelation: input.secondaryGuardianName ? 'Guardian' : '',
        };
        newParentInvite = {
          code: invCode,
          instituteId: institute.id,
          instituteName: institute.name,
          ownerUid: institute.ownerUid,
          role: 'parent',
          recordId: newParId,
          fullName: newParentRecord.fullName,
          phone: newParentRecord.phone,
          email: '',
          status: 'pending',
          claimedUid: '',
        };
      }

      const id = input.id || generateSafeId('stu');
      const payload: Omit<Student, 'createdAt' | 'updatedAt'> = {
        id,
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        fullName: sanitizeText(input.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
        rollNumber: sanitizeText(autoRoll, SCHEMA_LIMITS.ROLL_MAX),
        classLevel: sanitizeText(input.classLevel, SCHEMA_LIMITS.CLASS_LEVEL_MAX),
        batchId: batch?.id || input.batchId,
        batchName: sanitizeText(batch?.name || 'General Batch', SCHEMA_LIMITS.FULL_NAME_MAX),
        parentId: linkedParent?.id || newParentRecord?.id || input.parentId || '',
        parentName: sanitizeText(
          linkedParent?.fullName || newParentRecord?.fullName || input.parentName,
          SCHEMA_LIMITS.FULL_NAME_MAX
        ),
        parentPhone: sanitizeText(
          linkedParent?.phone || newParentRecord?.phone || formattedPhone,
          SCHEMA_LIMITS.PHONE_MAX
        ),
        parentUid: linkedParent?.linkedUid || '',
        teacherUid: batch?.teacherUid || '',
        status: input.status,
        admissionDate: sanitizeText(input.admissionDate || getTodayISO(), 20),
        secondaryGuardianName: sanitizeText(
          input.secondaryGuardianName ??
            (linkedParent?.secondaryGuardianName
              ? `${linkedParent.secondaryGuardianName}${linkedParent.secondaryGuardianRelation ? ` (${linkedParent.secondaryGuardianRelation})` : ''}`
              : ''),
          SCHEMA_LIMITS.FULL_NAME_MAX
        ),
        secondaryGuardianPhone: sanitizeText(
          input.secondaryGuardianPhone
            ? formatIndianPhone(input.secondaryGuardianPhone)
            : linkedParent?.secondaryGuardianPhone || '',
          SCHEMA_LIMITS.PHONE_MAX
        ),
      };

      if (isDemoMode) {
        updateDemo((cur) => {
          const exists = cur.students.some((s) => s.id === id);
          const now = new Date().toISOString();
          const nextStudents = exists
            ? cur.students.map((s) => (s.id === id ? { ...s, ...payload, updatedAt: now } : s))
            : [{ ...payload, createdAt: now, updatedAt: now }, ...cur.students];
          const nextParents = newParentRecord
            ? [{ ...newParentRecord, createdAt: now, updatedAt: now }, ...cur.parents]
            : cur.parents;
          const nextInvitations = newParentInvite
            ? [{ ...newParentInvite, createdAt: now, updatedAt: now }, ...(cur.invitations || [])]
            : cur.invitations || [];
          return {
            ...cur,
            students: nextStudents,
            parents: nextParents,
            invitations: nextInvitations,
          };
        });
        addToast(
          'success',
          input.id ? 'Student updated' : 'Student added',
          `${payload.fullName} (${payload.rollNumber})`
        );
        return true;
      }

      try {
        if (newParentRecord && newParentInvite) {
          await createSubDoc<ParentRecord>(institute.id, 'parents', newParentRecord);
          await createInvitationDoc(newParentInvite);
        }
        if (input.id) {
          await updateSubDoc(institute.id, 'students', id, {
            fullName: payload.fullName,
            rollNumber: payload.rollNumber,
            classLevel: payload.classLevel,
            batchId: payload.batchId,
            batchName: payload.batchName,
            parentId: payload.parentId,
            parentName: payload.parentName,
            parentPhone: payload.parentPhone,
            parentUid: payload.parentUid,
            teacherUid: payload.teacherUid,
            status: payload.status,
            admissionDate: payload.admissionDate,
            secondaryGuardianName: payload.secondaryGuardianName,
            secondaryGuardianPhone: payload.secondaryGuardianPhone,
          });
        } else {
          await createSubDoc<Student>(institute.id, 'students', payload);
        }
        addToast(
          'success',
          input.id ? 'Student updated' : 'Student added',
          `${payload.fullName} (${payload.rollNumber})`
        );
        return true;
      } catch {
        addToast('error', 'Could not save student', 'Please check all fields and try again.');
        return false;
      }
    },
    [institute, students, batches, parents, isDemoMode, updateDemo, addToast]
  );

  const deleteStudent = useCallback(
    async (studentId: string) => {
      if (!institute) return false;
      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          students: cur.students.filter((s) => s.id !== studentId),
        }));
        addToast('success', 'Student removed');
        return true;
      }
      try {
        await deleteSubDoc(institute.id, 'students', studentId);
        addToast('success', 'Student removed');
        return true;
      } catch {
        addToast('error', 'Could not remove student');
        return false;
      }
    },
    [institute, isDemoMode, updateDemo, addToast]
  );

  const transferStudentBatch = useCallback(
    async (studentId: string, targetBatchId: string) => {
      if (!institute) return false;
      const student = students.find((s) => s.id === studentId);
      const targetBatch = batches.find((b) => b.id === targetBatchId);
      if (!student || !targetBatch) {
        addToast('error', 'Please select a valid target batch');
        return false;
      }
      if (student.batchId === targetBatch.id) {
        addToast('info', 'Already in this batch', `${student.fullName} is already enrolled in ${targetBatch.name}.`);
        return false;
      }

      const updates = {
        batchId: targetBatch.id,
        batchName: sanitizeText(targetBatch.name, SCHEMA_LIMITS.FULL_NAME_MAX),
        classLevel: sanitizeText(targetBatch.classLevel || student.classLevel, SCHEMA_LIMITS.CLASS_LEVEL_MAX),
        teacherUid: targetBatch.teacherUid || '',
      };

      if (isDemoMode) {
        const now = new Date().toISOString();
        updateDemo((cur) => ({
          ...cur,
          students: cur.students.map((s) =>
            s.id === studentId ? { ...s, ...updates, updatedAt: now } : s
          ),
        }));
        addToast(
          'success',
          'Student transferred',
          `${student.fullName} moved to ${targetBatch.name}.`
        );
        return true;
      }

      try {
        await updateSubDoc(institute.id, 'students', studentId, updates);
        addToast(
          'success',
          'Student transferred',
          `${student.fullName} moved to ${targetBatch.name}.`
        );
        return true;
      } catch {
        addToast('error', 'Could not transfer student');
        return false;
      }
    },
    [institute, students, batches, isDemoMode, updateDemo, addToast]
  );

  const toggleStudentStatus = useCallback(
    async (studentId: string) => {
      if (!institute) return false;
      const student = students.find((s) => s.id === studentId);
      if (!student) return false;
      const nextStatus: 'active' | 'inactive' = student.status === 'active' ? 'inactive' : 'active';

      if (isDemoMode) {
        const now = new Date().toISOString();
        updateDemo((cur) => ({
          ...cur,
          students: cur.students.map((s) =>
            s.id === studentId ? { ...s, status: nextStatus, updatedAt: now } : s
          ),
        }));
        addToast(
          'success',
          nextStatus === 'active' ? 'Student activated' : 'Student deactivated',
          `${student.fullName} is now ${nextStatus}.`
        );
        return true;
      }

      try {
        await updateSubDoc(institute.id, 'students', studentId, { status: nextStatus });
        addToast(
          'success',
          nextStatus === 'active' ? 'Student activated' : 'Student deactivated',
          `${student.fullName} is now ${nextStatus}.`
        );
        return true;
      } catch {
        addToast('error', 'Could not update student status');
        return false;
      }
    },
    [institute, students, isDemoMode, updateDemo, addToast]
  );

  const importStudentsBulk = useCallback(
    async (
      rows: Array<{
        fullName: string;
        rollNumber: string;
        classLevel: string;
        batchId: string;
        parentName: string;
        parentPhone: string;
        admissionDate: string;
        status: 'active' | 'inactive';
      }>
    ): Promise<{ imported: number; skipped: number }> => {
      if (!institute || rows.length === 0) return { imported: 0, skipped: 0 };

      const now = new Date().toISOString();
      const createdStudents: Omit<Student, 'createdAt' | 'updatedAt'>[] = [];
      const createdParents: Omit<ParentRecord, 'createdAt' | 'updatedAt'>[] = [];
      const createdInvites: Omit<Invitation, 'createdAt' | 'updatedAt'>[] = [];
      const parentByPhone10 = new Map<string, { id: string; fullName: string; phone: string; linkedUid: string }>();

      for (const p of parents) {
        const p10 = normalizePhoneDigits(p.phone).slice(-10);
        if (p10.length === 10) {
          parentByPhone10.set(p10, { id: p.id, fullName: p.fullName, phone: p.phone, linkedUid: p.linkedUid });
        }
      }

      const allKnownStudents = [...students];
      let skipped = 0;

      for (const row of rows) {
        const dup = findDuplicateStudent(allKnownStudents, {
          fullName: row.fullName,
          rollNumber: row.rollNumber,
          parentPhone: row.parentPhone,
        });
        if (dup.isDuplicate) {
          skipped += 1;
          continue;
        }

        const batch = batches.find((b) => b.id === row.batchId) || batches[0];
        const formattedPhone = formatIndianPhone(row.parentPhone);
        const p10 = normalizePhoneDigits(formattedPhone).slice(-10);

        let matchedParent = parentByPhone10.get(p10);
        if (!matchedParent && p10.length === 10) {
          const parId = generateSafeId('par');
          const invCode = generateInviteCode('parent');
          const newPar: Omit<ParentRecord, 'createdAt' | 'updatedAt'> = {
            id: parId,
            instituteId: institute.id,
            ownerUid: institute.ownerUid,
            fullName: sanitizeText(row.parentName, SCHEMA_LIMITS.FULL_NAME_MAX),
            phone: sanitizeText(formattedPhone, SCHEMA_LIMITS.PHONE_MAX),
            email: '',
            relation: 'Parent',
            preferredChannel: 'whatsapp',
            inviteCode: invCode,
            linkedUid: '',
            secondaryGuardianName: '',
            secondaryGuardianPhone: '',
            secondaryGuardianRelation: '',
          };
          createdParents.push(newPar);
          createdInvites.push({
            code: invCode,
            instituteId: institute.id,
            instituteName: institute.name,
            ownerUid: institute.ownerUid,
            role: 'parent',
            recordId: parId,
            fullName: newPar.fullName,
            phone: newPar.phone,
            email: '',
            status: 'pending',
            claimedUid: '',
          });
          matchedParent = { id: parId, fullName: newPar.fullName, phone: newPar.phone, linkedUid: '' };
          parentByPhone10.set(p10, matchedParent);
        }

        const stuId = generateSafeId('stu');
        const stuDoc: Omit<Student, 'createdAt' | 'updatedAt'> = {
          id: stuId,
          instituteId: institute.id,
          ownerUid: institute.ownerUid,
          fullName: sanitizeText(row.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
          rollNumber: sanitizeText(row.rollNumber, SCHEMA_LIMITS.ROLL_MAX),
          classLevel: sanitizeText(row.classLevel || batch?.classLevel || 'Class 10', SCHEMA_LIMITS.CLASS_LEVEL_MAX),
          batchId: batch?.id || row.batchId,
          batchName: sanitizeText(batch?.name || 'General Batch', SCHEMA_LIMITS.FULL_NAME_MAX),
          parentId: matchedParent?.id || '',
          parentName: sanitizeText(matchedParent?.fullName || row.parentName, SCHEMA_LIMITS.FULL_NAME_MAX),
          parentPhone: sanitizeText(matchedParent?.phone || formattedPhone, SCHEMA_LIMITS.PHONE_MAX),
          parentUid: matchedParent?.linkedUid || '',
          teacherUid: batch?.teacherUid || '',
          status: row.status || 'active',
          admissionDate: sanitizeText(row.admissionDate || getTodayISO(), 20),
          secondaryGuardianName: '',
          secondaryGuardianPhone: '',
        };
        createdStudents.push(stuDoc);
        allKnownStudents.push(stuDoc);
      }

      if (createdStudents.length === 0) {
        addToast('info', 'No new students imported', 'All rows matched existing student records.');
        return { imported: 0, skipped };
      }

      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          students: [
            ...createdStudents.map((s) => ({ ...s, createdAt: now, updatedAt: now })),
            ...cur.students,
          ],
          parents: [
            ...createdParents.map((p) => ({ ...p, createdAt: now, updatedAt: now })),
            ...cur.parents,
          ],
          invitations: [
            ...createdInvites.map((inv) => ({ ...inv, createdAt: now, updatedAt: now })),
            ...(cur.invitations || []),
          ],
        }));
        addToast(
          'success',
          `Imported ${createdStudents.length} students`,
          createdParents.length > 0
            ? `${createdParents.length} parent accounts & invite codes linked automatically.`
            : 'All students added to their batches.'
        );
        return { imported: createdStudents.length, skipped };
      }

      try {
        await Promise.all([
          ...createdParents.map((p) => createSubDoc<ParentRecord>(institute.id, 'parents', p)),
          ...createdInvites.map((inv) => createInvitationDoc(inv)),
          ...createdStudents.map((s) => createSubDoc<Student>(institute.id, 'students', s)),
        ]);
        addToast(
          'success',
          `Imported ${createdStudents.length} students`,
          createdParents.length > 0
            ? `${createdParents.length} parent accounts & invite codes linked automatically.`
            : 'All students saved to Firebase.'
        );
        return { imported: createdStudents.length, skipped };
      } catch {
        addToast('error', 'CSV import failed', 'Could not save all records. Please check your connection.');
        return { imported: 0, skipped: rows.length };
      }
    },
    [institute, students, parents, batches, isDemoMode, updateDemo, addToast]
  );

  // Parents CRUD + Child Linking + Invitation Generation
  const saveParent = useCallback(
    async (input: {
      id?: string;
      fullName: string;
      phone: string;
      email: string;
      relation: string;
      preferredChannel: PreferredChannel;
      whatsappOptIn?: boolean;
      secondaryGuardianName?: string;
      secondaryGuardianPhone?: string;
      secondaryGuardianRelation?: string;
      linkedStudentIds?: string[];
      regenerateInvite?: boolean;
    }) => {
      if (!institute) return false;
      const id = input.id || generateSafeId('par');
      const existingParent = parents.find((p) => p.id === id);
      const inviteCode =
        input.regenerateInvite || !existingParent?.inviteCode
          ? generateInviteCode('parent')
          : existingParent.inviteCode;

      const formattedPhone = formatIndianPhone(input.phone);
      const formattedSecPhone = input.secondaryGuardianPhone
        ? formatIndianPhone(input.secondaryGuardianPhone)
        : existingParent?.secondaryGuardianPhone || '';

      const payload: Omit<ParentRecord, 'createdAt' | 'updatedAt'> = {
        id,
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        fullName: sanitizeText(input.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
        phone: sanitizeText(formattedPhone, SCHEMA_LIMITS.PHONE_MAX),
        email: sanitizeText(input.email, SCHEMA_LIMITS.EMAIL_MAX),
        relation: sanitizeText(input.relation || 'Parent', SCHEMA_LIMITS.RELATION_MAX),
        preferredChannel: input.preferredChannel,
        whatsappOptIn:
          input.whatsappOptIn !== undefined
            ? input.whatsappOptIn
            : existingParent?.whatsappOptIn ?? input.preferredChannel === 'whatsapp',
        inviteCode,
        linkedUid: existingParent?.linkedUid || '',
        secondaryGuardianName: sanitizeText(
          input.secondaryGuardianName ?? existingParent?.secondaryGuardianName ?? '',
          SCHEMA_LIMITS.FULL_NAME_MAX
        ),
        secondaryGuardianPhone: sanitizeText(formattedSecPhone, SCHEMA_LIMITS.PHONE_MAX),
        secondaryGuardianRelation: sanitizeText(
          input.secondaryGuardianRelation ?? existingParent?.secondaryGuardianRelation ?? '',
          SCHEMA_LIMITS.RELATION_MAX
        ),
      };

      const selectedStudentIds =
        input.linkedStudentIds !== undefined
          ? input.linkedStudentIds
          : students.filter((s) => s.parentId === id).map((s) => s.id);

      const invitationDoc: Omit<Invitation, 'createdAt' | 'updatedAt'> = {
        code: inviteCode,
        instituteId: institute.id,
        instituteName: institute.name,
        ownerUid: institute.ownerUid,
        role: 'parent',
        recordId: id,
        fullName: payload.fullName,
        phone: payload.phone,
        email: payload.email,
        status: payload.linkedUid ? 'claimed' : 'pending',
        claimedUid: payload.linkedUid,
      };

      const secLabel = payload.secondaryGuardianName
        ? `${payload.secondaryGuardianName}${payload.secondaryGuardianRelation ? ` (${payload.secondaryGuardianRelation})` : ''}`
        : '';

      if (isDemoMode) {
        updateDemo((cur) => {
          const exists = cur.parents.some((p) => p.id === id);
          const now = new Date().toISOString();
          const nextParents = exists
            ? cur.parents.map((p) => (p.id === id ? { ...p, ...payload, updatedAt: now } : p))
            : [{ ...payload, createdAt: now, updatedAt: now }, ...cur.parents];

          const nextStudents =
            input.linkedStudentIds !== undefined
              ? cur.students.map((s) => {
                  if (selectedStudentIds.includes(s.id)) {
                    return {
                      ...s,
                      parentId: id,
                      parentName: payload.fullName,
                      parentPhone: payload.phone,
                      parentUid: payload.linkedUid,
                      secondaryGuardianName: secLabel || s.secondaryGuardianName || '',
                      secondaryGuardianPhone: payload.secondaryGuardianPhone || s.secondaryGuardianPhone || '',
                      updatedAt: now,
                    };
                  }
                  if (s.parentId === id && !selectedStudentIds.includes(s.id)) {
                    return {
                      ...s,
                      parentId: '',
                      parentUid: '',
                      updatedAt: now,
                    };
                  }
                  return s;
                })
              : cur.students;

          const filteredInvs = (cur.invitations || []).filter((inv) => inv.recordId !== id);
          return {
            ...cur,
            parents: nextParents,
            students: nextStudents,
            invitations: [{ ...invitationDoc, createdAt: now, updatedAt: now }, ...filteredInvs],
          };
        });
        addToast(
          'success',
          input.id ? 'Parent updated' : 'Parent added',
          `${payload.fullName} • Invite code: ${inviteCode}`
        );
        return true;
      }

      try {
        if (input.id) {
          await updateSubDoc(institute.id, 'parents', id, {
            fullName: payload.fullName,
            phone: payload.phone,
            email: payload.email,
            relation: payload.relation,
            preferredChannel: payload.preferredChannel,
            whatsappOptIn: payload.whatsappOptIn,
            inviteCode: payload.inviteCode,
            linkedUid: payload.linkedUid,
            secondaryGuardianName: payload.secondaryGuardianName,
            secondaryGuardianPhone: payload.secondaryGuardianPhone,
            secondaryGuardianRelation: payload.secondaryGuardianRelation,
          });
        } else {
          await createSubDoc<ParentRecord>(institute.id, 'parents', payload);
        }

        if (existingParent?.inviteCode && existingParent.inviteCode !== inviteCode) {
          await deleteInvitationDoc(existingParent.inviteCode).catch(() => {});
        }
        await createInvitationDoc(invitationDoc);

        if (input.linkedStudentIds !== undefined) {
          const toLink = students.filter((s) => selectedStudentIds.includes(s.id));
          const toUnlink = students.filter(
            (s) => s.parentId === id && !selectedStudentIds.includes(s.id)
          );
          await Promise.all([
            ...toLink.map((s) =>
              updateSubDoc(institute.id, 'students', s.id, {
                parentId: id,
                parentName: payload.fullName,
                parentPhone: payload.phone,
                parentUid: payload.linkedUid,
                secondaryGuardianName: secLabel || s.secondaryGuardianName || '',
                secondaryGuardianPhone: payload.secondaryGuardianPhone || s.secondaryGuardianPhone || '',
              })
            ),
            ...toUnlink.map((s) =>
              updateSubDoc(institute.id, 'students', s.id, {
                parentId: '',
                parentUid: '',
              })
            ),
          ]);
        }

        addToast(
          'success',
          input.id ? 'Parent updated' : 'Parent added',
          `${payload.fullName} • Invite code: ${inviteCode}`
        );
        return true;
      } catch {
        addToast('error', 'Could not save parent record');
        return false;
      }
    },
    [institute, parents, students, isDemoMode, updateDemo, addToast]
  );

  const deleteParent = useCallback(
    async (parentId: string) => {
      if (!institute) return false;
      const existing = parents.find((p) => p.id === parentId);
      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          parents: cur.parents.filter((p) => p.id !== parentId),
          invitations: (cur.invitations || []).filter((inv) => inv.recordId !== parentId),
        }));
        addToast('success', 'Parent removed');
        return true;
      }
      try {
        await deleteSubDoc(institute.id, 'parents', parentId);
        if (existing?.inviteCode) {
          await deleteInvitationDoc(existing.inviteCode).catch(() => {});
        }
        addToast('success', 'Parent removed');
        return true;
      } catch {
        addToast('error', 'Could not remove parent');
        return false;
      }
    },
    [institute, parents, isDemoMode, updateDemo, addToast]
  );

  // Teachers CRUD + Batch Assignment + Invitation Generation
  const saveTeacher = useCallback(
    async (input: {
      id?: string;
      fullName: string;
      phone: string;
      email: string;
      subjects: string[];
      status: 'active' | 'inactive';
      assignedBatchIds?: string[];
      regenerateInvite?: boolean;
    }) => {
      if (!institute) return false;
      const id = input.id || generateSafeId('tch');
      const existingTeacher = teachers.find((t) => t.id === id);
      const cleanSubjects = input.subjects
        .map((s) => sanitizeText(s, SCHEMA_LIMITS.SUBJECT_ITEM_MAX))
        .filter(Boolean)
        .slice(0, SCHEMA_LIMITS.SUBJECTS_MAX_COUNT);
      const finalSubjects = cleanSubjects.length > 0 ? cleanSubjects : ['General'];

      const inviteCode =
        input.regenerateInvite || !existingTeacher?.inviteCode
          ? generateInviteCode('teacher')
          : existingTeacher.inviteCode;

      const payload: Omit<Teacher, 'createdAt' | 'updatedAt'> = {
        id,
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        fullName: sanitizeText(input.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
        phone: sanitizeText(input.phone, SCHEMA_LIMITS.PHONE_MAX),
        email: sanitizeText(input.email, SCHEMA_LIMITS.EMAIL_MAX),
        subjects: finalSubjects,
        inviteCode,
        linkedUid: existingTeacher?.linkedUid || '',
        status: input.status,
      };

      const selectedBatchIds =
        input.assignedBatchIds !== undefined
          ? input.assignedBatchIds
          : batches.filter((b) => b.teacherId === id).map((b) => b.id);

      const invitationDoc: Omit<Invitation, 'createdAt' | 'updatedAt'> = {
        code: inviteCode,
        instituteId: institute.id,
        instituteName: institute.name,
        ownerUid: institute.ownerUid,
        role: 'teacher',
        recordId: id,
        fullName: payload.fullName,
        phone: payload.phone,
        email: payload.email,
        status: payload.linkedUid ? 'claimed' : 'pending',
        claimedUid: payload.linkedUid,
      };

      if (isDemoMode) {
        updateDemo((cur) => {
          const exists = cur.teachers.some((t) => t.id === id);
          const now = new Date().toISOString();
          const nextTeachers = exists
            ? cur.teachers.map((t) => (t.id === id ? { ...t, ...payload, updatedAt: now } : t))
            : [{ ...payload, createdAt: now, updatedAt: now }, ...cur.teachers];

          const nextBatches =
            input.assignedBatchIds !== undefined
              ? cur.batches.map((b) => {
                  if (selectedBatchIds.includes(b.id)) {
                    return {
                      ...b,
                      teacherId: id,
                      teacherName: payload.fullName,
                      teacherUid: payload.linkedUid,
                      updatedAt: now,
                    };
                  }
                  if (b.teacherId === id && !selectedBatchIds.includes(b.id)) {
                    return {
                      ...b,
                      teacherId: '',
                      teacherName: 'Unassigned',
                      teacherUid: '',
                      updatedAt: now,
                    };
                  }
                  return b;
                })
              : cur.batches;

          const filteredInvs = (cur.invitations || []).filter((inv) => inv.recordId !== id);
          return {
            ...cur,
            teachers: nextTeachers,
            batches: nextBatches,
            invitations: [{ ...invitationDoc, createdAt: now, updatedAt: now }, ...filteredInvs],
          };
        });
        addToast(
          'success',
          input.id ? 'Teacher updated' : 'Teacher added',
          `${payload.fullName} • Invite code: ${inviteCode}`
        );
        return true;
      }

      try {
        if (input.id) {
          await updateSubDoc(institute.id, 'teachers', id, {
            fullName: payload.fullName,
            phone: payload.phone,
            email: payload.email,
            subjects: payload.subjects,
            inviteCode: payload.inviteCode,
            linkedUid: payload.linkedUid,
            status: payload.status,
          });
        } else {
          await createSubDoc<Teacher>(institute.id, 'teachers', payload);
        }

        if (existingTeacher?.inviteCode && existingTeacher.inviteCode !== inviteCode) {
          await deleteInvitationDoc(existingTeacher.inviteCode).catch(() => {});
        }
        await createInvitationDoc(invitationDoc);

        if (input.assignedBatchIds !== undefined) {
          const toAssign = batches.filter((b) => selectedBatchIds.includes(b.id));
          const toUnassign = batches.filter(
            (b) => b.teacherId === id && !selectedBatchIds.includes(b.id)
          );
          await Promise.all([
            ...toAssign.map((b) =>
              updateSubDoc(institute.id, 'batches', b.id, {
                teacherId: id,
                teacherName: payload.fullName,
                teacherUid: payload.linkedUid,
              })
            ),
            ...toUnassign.map((b) =>
              updateSubDoc(institute.id, 'batches', b.id, {
                teacherId: '',
                teacherName: 'Unassigned',
                teacherUid: '',
              })
            ),
          ]);
        }

        addToast(
          'success',
          input.id ? 'Teacher updated' : 'Teacher added',
          `${payload.fullName} • Invite code: ${inviteCode}`
        );
        return true;
      } catch {
        addToast('error', 'Could not save teacher');
        return false;
      }
    },
    [institute, teachers, batches, isDemoMode, updateDemo, addToast]
  );

  const deleteTeacher = useCallback(
    async (teacherId: string) => {
      if (!institute) return false;
      const existing = teachers.find((t) => t.id === teacherId);
      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          teachers: cur.teachers.filter((t) => t.id !== teacherId),
          invitations: (cur.invitations || []).filter((inv) => inv.recordId !== teacherId),
        }));
        addToast('success', 'Teacher removed');
        return true;
      }
      try {
        await deleteSubDoc(institute.id, 'teachers', teacherId);
        if (existing?.inviteCode) {
          await deleteInvitationDoc(existing.inviteCode).catch(() => {});
        }
        addToast('success', 'Teacher removed');
        return true;
      } catch {
        addToast('error', 'Could not remove teacher');
        return false;
      }
    },
    [institute, teachers, isDemoMode, updateDemo, addToast]
  );

  // Batches CRUD
  const saveBatch = useCallback(
    async (input: {
      id?: string;
      name: string;
      subject: string;
      classLevel: string;
      scheduleDays: string[];
      startTime: string;
      endTime: string;
      room: string;
      teacherId: string;
      status: 'active' | 'paused';
    }) => {
      if (!institute) return false;
      const id = input.id || generateSafeId('bat');
      const assignedTeacher = teachers.find((t) => t.id === input.teacherId);
      const cleanDays = input.scheduleDays.slice(0, SCHEMA_LIMITS.SCHEDULE_DAYS_MAX_COUNT);
      const finalDays = cleanDays.length > 0 ? cleanDays : ['Mon', 'Wed', 'Fri'];

      const payload: Omit<Batch, 'createdAt' | 'updatedAt'> = {
        id,
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        name: sanitizeText(input.name, SCHEMA_LIMITS.FULL_NAME_MAX),
        subject: sanitizeText(input.subject, SCHEMA_LIMITS.SUBJECT_MAX),
        classLevel: sanitizeText(input.classLevel, SCHEMA_LIMITS.CLASS_LEVEL_MAX),
        scheduleDays: finalDays,
        startTime: sanitizeText(input.startTime, SCHEMA_LIMITS.TIME_MAX),
        endTime: sanitizeText(input.endTime, SCHEMA_LIMITS.TIME_MAX),
        room: sanitizeText(input.room, SCHEMA_LIMITS.ROOM_MAX),
        teacherId: assignedTeacher?.id || '',
        teacherName: sanitizeText(assignedTeacher?.fullName || 'Unassigned', SCHEMA_LIMITS.FULL_NAME_MAX),
        teacherUid: assignedTeacher?.linkedUid || '',
        status: input.status,
      };

      if (isDemoMode) {
        updateDemo((cur) => {
          const exists = cur.batches.some((b) => b.id === id);
          const now = new Date().toISOString();
          const nextBatches = exists
            ? cur.batches.map((b) => (b.id === id ? { ...b, ...payload, updatedAt: now } : b))
            : [{ ...payload, createdAt: now, updatedAt: now }, ...cur.batches];
          return { ...cur, batches: nextBatches };
        });
        addToast('success', input.id ? 'Batch updated' : 'Batch created', payload.name);
        return true;
      }

      try {
        if (input.id) {
          await updateSubDoc(institute.id, 'batches', id, {
            name: payload.name,
            subject: payload.subject,
            classLevel: payload.classLevel,
            scheduleDays: payload.scheduleDays,
            startTime: payload.startTime,
            endTime: payload.endTime,
            room: payload.room,
            teacherId: payload.teacherId,
            teacherName: payload.teacherName,
            teacherUid: payload.teacherUid,
            status: payload.status,
          });
        } else {
          await createSubDoc<Batch>(institute.id, 'batches', payload);
        }
        addToast('success', input.id ? 'Batch updated' : 'Batch created', payload.name);
        return true;
      } catch {
        addToast('error', 'Could not save batch');
        return false;
      }
    },
    [institute, teachers, isDemoMode, updateDemo, addToast]
  );

  const deleteBatch = useCallback(
    async (batchId: string) => {
      if (!institute) return false;
      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          batches: cur.batches.filter((b) => b.id !== batchId),
        }));
        addToast('success', 'Batch deleted');
        return true;
      }
      try {
        await deleteSubDoc(institute.id, 'batches', batchId);
        addToast('success', 'Batch deleted');
        return true;
      } catch {
        addToast('error', 'Could not delete batch');
        return false;
      }
    },
    [institute, isDemoMode, updateDemo, addToast]
  );

  // Merge synced attendance with any offline pending-sync records (deduplicated by date+batchId+studentId)
  const mergedAttendance = useMemo<AttendanceRecord[]>(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const rec of attendance) {
      const key = `${rec.date}__${rec.batchId}__${rec.studentId}`;
      map.set(key, { ...rec, syncStatus: rec.syncStatus || 'synced' });
    }
    for (const pending of pendingSyncRecords) {
      const key = `${pending.date}__${pending.batchId}__${pending.studentId}`;
      map.set(key, { ...pending, syncStatus: 'pending_sync' });
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.date !== b.date) return b.date.localeCompare(a.date);
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
  }, [attendance, pendingSyncRecords]);

  // Synchronize queued offline attendance records without creating duplicates
  const syncOfflineAttendance = useCallback(async (): Promise<number> => {
    if (!institute || pendingSyncRecords.length === 0) return 0;
    if (browserOffline || simulatedOffline) {
      addToast(
        'info',
        'Still offline',
        'Turn off Offline Mode or reconnect to the internet to sync waiting attendance records.'
      );
      return 0;
    }

    const toSync = [...pendingSyncRecords];
    const nowIso = new Date().toISOString();

    if (isDemoMode) {
      updateDemo((cur) => {
        const bySessionKey = new Map<string, AttendanceRecord>();
        for (const existing of cur.attendance) {
          const key = `${existing.date}__${existing.batchId}__${existing.studentId}`;
          bySessionKey.set(key, { ...existing, syncStatus: 'synced' });
        }
        for (const item of toSync) {
          const key = `${item.date}__${item.batchId}__${item.studentId}`;
          const prev = bySessionKey.get(key);
          bySessionKey.set(key, {
            ...item,
            id: prev?.id || item.id,
            syncStatus: 'synced',
            updatedAt: nowIso,
          });
        }
        return {
          ...cur,
          attendance: Array.from(bySessionKey.values()),
        };
      });
      persistPendingQueue([]);
      addToast(
        'success',
        'Offline attendance synced',
        `${toSync.length} waiting attendance ${toSync.length === 1 ? 'record has' : 'records have'} been safely synced.`
      );
      return toSync.length;
    }

    try {
      await Promise.all(
        toSync.map((rec) => {
          const existingMatch = attendance.find(
            (a) =>
              a.id === rec.id ||
              (a.date === rec.date && a.batchId === rec.batchId && a.studentId === rec.studentId)
          );
          const cleanRec: AttendanceRecord = {
            ...rec,
            id: existingMatch?.id || rec.id,
            syncStatus: 'synced',
          };
          const {
            createdAt: _c,
            updatedAt: _u,
            syncStatus: _s,
            ...firestoreFields
          } = cleanRec;
          void _c;
          void _u;
          void _s;

          if (existingMatch) {
            return updateSubDoc(institute.id, 'attendance', existingMatch.id, {
              status: firestoreFields.status,
              arrivalTime: firestoreFields.arrivalTime,
              note: firestoreFields.note,
              markedByName: firestoreFields.markedByName,
              markedById: firestoreFields.markedById || '',
              markedAtTime: firestoreFields.markedAtTime || '',
              studentRollNumber: firestoreFields.studentRollNumber || '',
              lastCorrectedBy: firestoreFields.lastCorrectedBy || '',
              lastCorrectedById: firestoreFields.lastCorrectedById || '',
              lastCorrectedAt: firestoreFields.lastCorrectedAt || '',
              lastCorrectionReason: firestoreFields.lastCorrectionReason || '',
              previousStatus: firestoreFields.previousStatus || '',
              correctionCount: firestoreFields.correctionCount || 0,
              correctionLog: firestoreFields.correctionLog || [],
              parentNotified: firestoreFields.parentNotified,
              parentReply: firestoreFields.parentReply,
            });
          }
          return createSubDoc<AttendanceRecord>(institute.id, 'attendance', firestoreFields);
        })
      );
      persistPendingQueue([]);
      addToast(
        'success',
        'Offline attendance synced',
        `${toSync.length} waiting attendance ${toSync.length === 1 ? 'record has' : 'records have'} been synced to cloud.`
      );
      return toSync.length;
    } catch {
      addToast(
        'error',
        'Sync incomplete',
        'Could not reach server. Records remain safely stored on your device.'
      );
      return 0;
    }
  }, [
    institute,
    pendingSyncRecords,
    browserOffline,
    simulatedOffline,
    isDemoMode,
    attendance,
    updateDemo,
    persistPendingQueue,
    addToast,
  ]);

  const setSimulatedOffline = useCallback(
    (offline: boolean) => {
      setSimulatedOfflineState(offline);
      if (offline) {
        addToast(
          'info',
          'Offline mode active',
          'Attendance you mark now will be saved on this device and queued for sync.'
        );
      } else {
        addToast('info', 'Back online', 'Connection restored.');
      }
    },
    [addToast]
  );

  // Auto-sync queued records whenever connection transitions back to online
  useEffect(() => {
    if (!isOffline && pendingSyncRecords.length > 0 && institute) {
      const timer = setTimeout(() => {
        syncOfflineAttendance().catch(() => {});
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [isOffline, pendingSyncRecords.length, institute, syncOfflineAttendance]);

  // Bulk / Daily Attendance Saving + Parent Notification Dispatch + Audit & Offline Support
  const saveBatchAttendance = useCallback(
    async (input: {
      batchId: string;
      date: string;
      markedByName: string;
      markedById?: string;
      correctionReason?: string;
      entries: {
        studentId: string;
        status: AttendanceStatus;
        arrivalTime: string;
        note: string;
      }[];
      notifyParents: boolean;
    }) => {
      if (!institute) return false;
      const batch = batches.find((b) => b.id === input.batchId);
      if (!batch) return false;

      // Enforce teacher batch assignment check
      if (activeRole === 'teacher') {
        const currentTeacher = teachers.find((t) => t.id === activeTeacherId) || teachers[0];
        if (currentTeacher && batch.teacherId !== currentTeacher.id) {
          addToast('error', 'Access denied', 'You can only mark or correct attendance for your assigned batches.');
          return false;
        }
      }

      const nowIso = new Date().toISOString();
      const actualMarkingTime = getCurrentTimeLabel();
      const resolvedMarkerId = sanitizeText(
        input.markedById ||
          (activeRole === 'teacher' ? activeTeacherId : userProfile?.uid || 'owner'),
        SCHEMA_LIMITS.ID_MAX
      );
      const cleanMarkerName = sanitizeText(input.markedByName, SCHEMA_LIMITS.FULL_NAME_MAX);

      const newRecords: AttendanceRecord[] = [];
      const newNotifications: NotificationItem[] = [];
      const newFollowups: FollowUpTask[] = [];
      let correctedCount = 0;

      for (const entry of input.entries) {
        const student = students.find((s) => s.id === entry.studentId);
        if (!student) continue;

        // Prevent duplicate attendance for same student, batch, and date
        const existingRec = mergedAttendance.find(
          (a) =>
            (a.date === input.date && a.batchId === batch.id && a.studentId === student.id) ||
            a.id === `att_${input.date.replace(/-/g, '')}_${student.id}`
        );

        const recordId =
          existingRec?.id ||
          `att_${input.date.replace(/-/g, '')}_${batch.id}_${student.id}`.slice(0, SCHEMA_LIMITS.ID_MAX);

        const arrival =
          entry.status === 'absent'
            ? ''
            : sanitizeText(entry.arrivalTime || actualMarkingTime, SCHEMA_LIMITS.ARRIVAL_TIME_MAX);

        const isStatusCorrection = Boolean(existingRec && existingRec.status !== entry.status);
        const reasonForChange = sanitizeText(
          input.correctionReason || entry.note || 'Updated during attendance review',
          SCHEMA_LIMITS.NOTE_MAX
        );

        let nextCorrectionLog = existingRec?.correctionLog ? [...existingRec.correctionLog] : [];
        let nextCorrectionCount = existingRec?.correctionCount || 0;
        let lastCorrectedBy = existingRec?.lastCorrectedBy || '';
        let lastCorrectedById = existingRec?.lastCorrectedById || '';
        let lastCorrectedAt = existingRec?.lastCorrectedAt || '';
        let lastCorrectionReason = existingRec?.lastCorrectionReason || '';
        let previousStatus = existingRec?.previousStatus || '';

        if (isStatusCorrection && existingRec) {
          correctedCount += 1;
          nextCorrectionCount += 1;
          previousStatus = existingRec.status;
          lastCorrectedBy = cleanMarkerName;
          lastCorrectedById = resolvedMarkerId;
          lastCorrectedAt = `${getTodayISO()} ${actualMarkingTime}`;
          lastCorrectionReason = reasonForChange;
          const auditLine = sanitizeText(
            `${getTodayISO()} ${actualMarkingTime} · ${cleanMarkerName} (${resolvedMarkerId}) changed ${existingRec.status.toUpperCase()} → ${entry.status.toUpperCase()} · Reason: ${reasonForChange}`,
            300
          );
          nextCorrectionLog = [auditLine, ...nextCorrectionLog].slice(0, 20);
        }

        const rec: AttendanceRecord = {
          id: recordId,
          instituteId: institute.id,
          ownerUid: institute.ownerUid,
          date: input.date,
          batchId: batch.id,
          batchName: sanitizeText(batch.name, SCHEMA_LIMITS.FULL_NAME_MAX),
          studentId: student.id,
          studentName: sanitizeText(student.fullName, SCHEMA_LIMITS.FULL_NAME_MAX),
          studentRollNumber: sanitizeText(student.rollNumber || '', SCHEMA_LIMITS.ROLL_MAX),
          parentId: student.parentId,
          parentUid: student.parentUid,
          teacherUid: batch.teacherUid,
          status: entry.status,
          arrivalTime: arrival,
          note: sanitizeText(entry.note || (isStatusCorrection ? reasonForChange : ''), SCHEMA_LIMITS.NOTE_MAX),
          markedByName: existingRec?.markedByName || cleanMarkerName,
          markedById: existingRec?.markedById || resolvedMarkerId,
          markedAtTime: existingRec?.markedAtTime || actualMarkingTime,
          lastCorrectedBy,
          lastCorrectedById,
          lastCorrectedAt,
          lastCorrectionReason,
          previousStatus,
          correctionCount: nextCorrectionCount,
          correctionLog: nextCorrectionLog,
          syncStatus: isOffline ? 'pending_sync' : 'synced',
          parentNotified: input.notifyParents,
          parentReply: existingRec?.parentReply || '',
          parentReplyTime: existingRec?.parentReplyTime || '',
          parentReplyOption: existingRec?.parentReplyOption || '',
          parentReportedArrival: existingRec?.parentReportedArrival || false,
          arrivalVerificationStatus: existingRec?.arrivalVerificationStatus || 'none',
          createdAt: existingRec?.createdAt || nowIso,
          updatedAt: nowIso,
        };
        newRecords.push(rec);

        if (input.notifyParents && (!existingRec || isStatusCorrection)) {
          const shouldSend =
            entry.status === 'present' ||
            (entry.status === 'absent' && institute.notifyOnAbsent) ||
            (entry.status === 'late' && institute.notifyOnLate);

          if (shouldSend) {
            const parentRecord = parents.find((p) => p.id === student.parentId);
            const parentOptIn = parentRecord ? parentRecord.whatsappOptIn !== false : true;
            const title = isStatusCorrection
              ? `Attendance Updated (${entry.status.toUpperCase()}) — ${batch.name}`
              : entry.status === 'present'
                ? `Present — ${batch.name}`
                : entry.status === 'late'
                  ? `Late arrival — ${batch.name}`
                  : `Attendance Update — ${student.fullName} (Absent)`;

            const rawMessage =
              entry.status === 'absent' && !isStatusCorrection
                ? formatAbsenceParentMessage(student.fullName, batch.startTime, batch.name)
                : isStatusCorrection
                  ? `${student.fullName}'s attendance for ${batch.name} (${input.date}) was updated to ${entry.status.toUpperCase()} by ${cleanMarkerName}. Reason: ${reasonForChange}.`
                  : entry.status === 'present'
                    ? `${student.fullName} reached ${batch.name} at ${arrival}. Marked by ${cleanMarkerName}.`
                    : `${student.fullName} reached ${batch.name} late at ${arrival}.${entry.note ? ` Note: ${entry.note}` : ''}`;

            const pushStatus =
              institute.enablePushNotifications === false
                ? 'disabled'
                : triggerBrowserPushNotification(title, rawMessage.split('\n').slice(0, 3).join(' '));

            const initialWhatsAppStatus = resolveInitialWhatsAppStatus(parentOptIn, false);

            // Non-blocking call to backend notification dispatcher for official WhatsApp Business API template check
            if (!isOffline && entry.status === 'absent') {
              fetch('/api/notifications/dispatch', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  studentName: student.fullName,
                  batchName: batch.name,
                  classStartTime: batch.startTime,
                  parentName: student.parentName,
                  parentPhone: student.parentPhone,
                  whatsappOptIn: parentOptIn,
                  templateName: institute.whatsappTemplateName || 'classpulse_attendance_alert',
                  customMessage: rawMessage,
                }),
              }).catch(() => {});
            }

            newNotifications.push({
              id: generateSafeId('not'),
              instituteId: institute.id,
              ownerUid: institute.ownerUid,
              recipientRole: 'parent',
              recipientName: student.parentName,
              parentId: student.parentId,
              parentUid: student.parentUid,
              teacherUid: batch.teacherUid,
              studentId: student.id,
              studentName: student.fullName,
              batchId: batch.id,
              batchName: batch.name,
              batchStartTime: batch.startTime,
              attendanceRecordId: recordId,
              parentPhone: student.parentPhone,
              title: sanitizeText(title, SCHEMA_LIMITS.TITLE_MAX),
              message: rawMessage.slice(0, SCHEMA_LIMITS.MESSAGE_MAX),
              category: 'attendance',
              read: false,
              replyText: '',
              replyOption: '',
              repliedAt: '',
              needsReply: entry.status === 'absent',
              sentAtLabel: actualMarkingTime,
              inAppStatus: 'delivered',
              pushStatus,
              whatsappStatus: initialWhatsAppStatus,
              emailStatus: 'not_enabled',
              templateName:
                entry.status === 'absent'
                  ? institute.whatsappTemplateName || 'classpulse_attendance_alert'
                  : 'classpulse_attendance_update',
              followUpStatus: entry.status === 'absent' ? 'awaiting_reply' : 'not_required',
              arrivalVerificationStatus: 'none',
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          }
        }
      }

      // Offline handling: store in local queue and deduplicate by (date, batchId, studentId)
      if (isOffline) {
        const queueMap = new Map<string, AttendanceRecord>();
        for (const q of pendingSyncRecords) {
          queueMap.set(`${q.date}__${q.batchId}__${q.studentId}`, q);
        }
        for (const rec of newRecords) {
          queueMap.set(`${rec.date}__${rec.batchId}__${rec.studentId}`, {
            ...rec,
            syncStatus: 'pending_sync',
          });
        }
        persistPendingQueue(Array.from(queueMap.values()));
        addToast(
          'info',
          'Saved offline (waiting to sync)',
          `${newRecords.length} attendance ${newRecords.length === 1 ? 'record' : 'records'} stored safely on device and will sync automatically when online.`
        );
        return true;
      }

      if (isDemoMode) {
        updateDemo((cur) => {
          const bySessionKey = new Map<string, AttendanceRecord>();
          for (const existing of cur.attendance) {
            bySessionKey.set(`${existing.date}__${existing.batchId}__${existing.studentId}`, existing);
          }
          for (const rec of newRecords) {
            bySessionKey.set(`${rec.date}__${rec.batchId}__${rec.studentId}`, {
              ...rec,
              syncStatus: 'synced',
            });
          }
          return {
            ...cur,
            attendance: Array.from(bySessionKey.values()),
            notifications: [...newNotifications, ...cur.notifications],
            followups: [...newFollowups, ...cur.followups],
          };
        });
        addToast(
          'success',
          correctedCount > 0 ? 'Attendance & corrections saved' : 'Attendance saved',
          input.notifyParents
            ? `${newRecords.length} students recorded${correctedCount > 0 ? ` (${correctedCount} corrected)` : ''} and parent updates sent.`
            : `${newRecords.length} students recorded${correctedCount > 0 ? ` (${correctedCount} corrected)` : ''}.`
        );
        return true;
      }

      try {
        await Promise.all(
          newRecords.map((rec) => {
            const exists = attendance.some((a) => a.id === rec.id);
            const {
              createdAt: _c,
              updatedAt: _u,
              syncStatus: _s,
              ...firestoreFields
            } = rec;
            void _c;
            void _u;
            void _s;

            if (exists) {
              return updateSubDoc(institute.id, 'attendance', rec.id, {
                status: firestoreFields.status,
                arrivalTime: firestoreFields.arrivalTime,
                note: firestoreFields.note,
                markedByName: firestoreFields.markedByName,
                markedById: firestoreFields.markedById || '',
                markedAtTime: firestoreFields.markedAtTime || '',
                studentRollNumber: firestoreFields.studentRollNumber || '',
                lastCorrectedBy: firestoreFields.lastCorrectedBy || '',
                lastCorrectedById: firestoreFields.lastCorrectedById || '',
                lastCorrectedAt: firestoreFields.lastCorrectedAt || '',
                lastCorrectionReason: firestoreFields.lastCorrectionReason || '',
                previousStatus: firestoreFields.previousStatus || '',
                correctionCount: firestoreFields.correctionCount || 0,
                correctionLog: firestoreFields.correctionLog || [],
                parentNotified: firestoreFields.parentNotified,
                parentReply: firestoreFields.parentReply,
              });
            }
            return createSubDoc<AttendanceRecord>(institute.id, 'attendance', firestoreFields);
          })
        );

        await Promise.all(
          newNotifications.map((n) => {
            const { createdAt: _c, updatedAt: _u, ...rest } = n;
            void _c;
            void _u;
            return createSubDoc<NotificationItem>(institute.id, 'notifications', rest);
          })
        );

        await Promise.all(
          newFollowups.map((f) => {
            const { createdAt: _c, updatedAt: _u, ...rest } = f;
            void _c;
            void _u;
            return createSubDoc<FollowUpTask>(institute.id, 'followups', rest);
          })
        );

        addToast(
          'success',
          correctedCount > 0 ? 'Attendance & corrections saved' : 'Attendance saved',
          input.notifyParents
            ? `${newRecords.length} students recorded${correctedCount > 0 ? ` (${correctedCount} corrected)` : ''} and parent updates sent.`
            : `${newRecords.length} students recorded${correctedCount > 0 ? ` (${correctedCount} corrected)` : ''}.`
        );
        return true;
      } catch {
        // Fallback to offline queue if Firestore write fails due to network loss
        const queueMap = new Map<string, AttendanceRecord>();
        for (const q of pendingSyncRecords) {
          queueMap.set(`${q.date}__${q.batchId}__${q.studentId}`, q);
        }
        for (const rec of newRecords) {
          queueMap.set(`${rec.date}__${rec.batchId}__${rec.studentId}`, {
            ...rec,
            syncStatus: 'pending_sync',
          });
        }
        persistPendingQueue(Array.from(queueMap.values()));
        addToast(
          'info',
          'Saved offline (waiting to sync)',
          'Network unavailable. Attendance saved to device and will sync when connection returns.'
        );
        return true;
      }
    },
    [
      institute,
      batches,
      students,
      parents,
      mergedAttendance,
      attendance,
      teachers,
      activeRole,
      activeTeacherId,
      userProfile?.uid,
      isOffline,
      pendingSyncRecords,
      persistPendingQueue,
      isDemoMode,
      updateDemo,
      addToast,
    ]
  );

  // Authorized single-record attendance correction with mandatory reason & audit trail
  const correctAttendanceRecord = useCallback(
    async (input: {
      recordId: string;
      newStatus: AttendanceStatus;
      arrivalTime: string;
      note?: string;
      reason: string;
      correctedByName: string;
      correctedById?: string;
    }) => {
      if (!institute) return false;
      const existingRec = mergedAttendance.find((a) => a.id === input.recordId);
      if (!existingRec) {
        addToast('error', 'Attendance record not found');
        return false;
      }

      const cleanReason = sanitizeText(input.reason, SCHEMA_LIMITS.NOTE_MAX);
      if (cleanReason.length < 3) {
        addToast('error', 'Reason required', 'Please enter a short reason for changing this attendance record.');
        return false;
      }

      const batch = batches.find((b) => b.id === existingRec.batchId);
      if (activeRole === 'teacher') {
        const currentTeacher = teachers.find((t) => t.id === activeTeacherId) || teachers[0];
        if (currentTeacher && batch && batch.teacherId !== currentTeacher.id) {
          addToast('error', 'Access denied', 'You can only correct attendance for your assigned batches.');
          return false;
        }
      }

      const nowIso = new Date().toISOString();
      const timeLabel = getCurrentTimeLabel();
      const cleanName = sanitizeText(input.correctedByName, SCHEMA_LIMITS.FULL_NAME_MAX);
      const cleanById = sanitizeText(
        input.correctedById || (activeRole === 'teacher' ? activeTeacherId : userProfile?.uid || 'owner'),
        SCHEMA_LIMITS.ID_MAX
      );
      const nextArrival =
        input.newStatus === 'absent'
          ? ''
          : sanitizeText(input.arrivalTime || existingRec.arrivalTime || timeLabel, SCHEMA_LIMITS.ARRIVAL_TIME_MAX);

      const auditEntry = sanitizeText(
        `${getTodayISO()} ${timeLabel} · ${cleanName} (${cleanById}) changed ${existingRec.status.toUpperCase()} → ${input.newStatus.toUpperCase()} · Reason: ${cleanReason}`,
        300
      );

      const updatedRecord: AttendanceRecord = {
        ...existingRec,
        status: input.newStatus,
        arrivalTime: nextArrival,
        note: sanitizeText(input.note ?? cleanReason, SCHEMA_LIMITS.NOTE_MAX),
        previousStatus: existingRec.status,
        lastCorrectedBy: cleanName,
        lastCorrectedById: cleanById,
        lastCorrectedAt: `${getTodayISO()} ${timeLabel}`,
        lastCorrectionReason: cleanReason,
        correctionCount: (existingRec.correctionCount || 0) + 1,
        correctionLog: [auditEntry, ...(existingRec.correctionLog || [])].slice(0, 20),
        syncStatus: isOffline ? 'pending_sync' : 'synced',
        updatedAt: nowIso,
      };

      if (isOffline) {
        const queueMap = new Map<string, AttendanceRecord>();
        for (const q of pendingSyncRecords) {
          queueMap.set(`${q.date}__${q.batchId}__${q.studentId}`, q);
        }
        queueMap.set(`${updatedRecord.date}__${updatedRecord.batchId}__${updatedRecord.studentId}`, updatedRecord);
        persistPendingQueue(Array.from(queueMap.values()));
        addToast(
          'info',
          'Correction saved offline',
          `${existingRec.studentName} marked ${input.newStatus.toUpperCase()}. Waiting to sync.`
        );
        return true;
      }

      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          attendance: cur.attendance.map((a) => (a.id === existingRec.id ? updatedRecord : a)),
        }));
        // Also remove from pendingSyncRecords if it was queued earlier
        if (pendingSyncRecords.some((p) => p.id === existingRec.id)) {
          persistPendingQueue(pendingSyncRecords.filter((p) => p.id !== existingRec.id));
        }
        addToast(
          'success',
          'Attendance record corrected',
          `${existingRec.studentName}: ${existingRec.status.toUpperCase()} → ${input.newStatus.toUpperCase()}`
        );
        return true;
      }

      try {
        await updateSubDoc(institute.id, 'attendance', existingRec.id, {
          status: updatedRecord.status,
          arrivalTime: updatedRecord.arrivalTime,
          note: updatedRecord.note,
          lastCorrectedBy: updatedRecord.lastCorrectedBy,
          lastCorrectedById: updatedRecord.lastCorrectedById,
          lastCorrectedAt: updatedRecord.lastCorrectedAt,
          lastCorrectionReason: updatedRecord.lastCorrectionReason,
          previousStatus: updatedRecord.previousStatus,
          correctionCount: updatedRecord.correctionCount,
          correctionLog: updatedRecord.correctionLog,
        });
        addToast(
          'success',
          'Attendance record corrected',
          `${existingRec.studentName}: ${existingRec.status.toUpperCase()} → ${input.newStatus.toUpperCase()}`
        );
        return true;
      } catch {
        addToast('error', 'Could not save attendance correction');
        return false;
      }
    },
    [
      institute,
      mergedAttendance,
      batches,
      activeRole,
      teachers,
      activeTeacherId,
      userProfile?.uid,
      isOffline,
      pendingSyncRecords,
      persistPendingQueue,
      isDemoMode,
      updateDemo,
      addToast,
    ]
  );

  const replyToAttendance = useCallback(
    async (recordId: string, replyText: string, replyOption?: ParentReplyOptionKey) => {
      if (!institute) return false;
      const clean = sanitizeText(replyText, SCHEMA_LIMITS.REPLY_MAX);
      if (!clean) return false;

      const targetRecord = mergedAttendance.find((a) => a.id === recordId);
      const timeLabel = getCurrentTimeLabel();
      const nowIso = new Date().toISOString();
      const isArrivalReport =
        replyOption === 'reached_coaching' ||
        clean.toLowerCase().includes('reached coaching');
      const resolvedOption: ParentReplyOptionKey =
        replyOption ||
        (isArrivalReport
          ? 'reached_coaching'
          : clean.toLowerCase().includes('on leave')
            ? 'on_leave'
            : clean.toLowerCase().includes('coming late')
              ? 'coming_late'
              : 'custom');

      const nextVerificationStatus = isArrivalReport
        ? ('pending_teacher_confirmation' as const)
        : targetRecord?.arrivalVerificationStatus || ('none' as const);
      const nextFollowUpStatus = isArrivalReport
        ? ('verification_requested' as const)
        : ('parent_replied' as const);

      const linkedNotification = notifications.find(
        (n) =>
          n.attendanceRecordId === recordId ||
          (targetRecord &&
            n.studentName === targetRecord.studentName &&
            n.recipientRole === 'parent' &&
            n.category === 'attendance')
      );

      const batch = batches.find((b) => b.id === targetRecord?.batchId);
      const student = students.find((s) => s.id === targetRecord?.studentId);
      const parentName = student?.parentName || linkedNotification?.recipientName || 'Parent';

      const staffNotif: Omit<NotificationItem, 'createdAt' | 'updatedAt'> | null = targetRecord
        ? {
            id: generateSafeId('not'),
            instituteId: institute.id,
            ownerUid: institute.ownerUid,
            recipientRole: 'teacher',
            recipientName: batch?.teacherName || institute.ownerName,
            parentId: targetRecord.parentId,
            parentUid: targetRecord.parentUid,
            teacherUid: targetRecord.teacherUid || batch?.teacherUid || '',
            studentId: targetRecord.studentId,
            studentName: targetRecord.studentName,
            batchId: targetRecord.batchId,
            batchName: targetRecord.batchName,
            batchStartTime: batch?.startTime || '',
            attendanceRecordId: targetRecord.id,
            parentPhone: student?.parentPhone || '',
            title: isArrivalReport
              ? `Arrival Confirmation Requested — ${targetRecord.studentName}`
              : `Parent Replied — ${targetRecord.studentName}`,
            message: isArrivalReport
              ? `${parentName} replied "${clean}" at ${timeLabel}. Attendance remains ABSENT until teacher/staff confirms ${targetRecord.studentName} has reached coaching.`
              : `${parentName} replied at ${timeLabel} for ${targetRecord.studentName}: "${clean}"`,
            category: 'attendance',
            read: false,
            replyText: clean,
            replyOption: resolvedOption,
            repliedAt: timeLabel,
            needsReply: false,
            sentAtLabel: timeLabel,
            inAppStatus: 'delivered',
            pushStatus: institute.enablePushNotifications === false ? 'disabled' : 'delivered',
            whatsappStatus: 'not_requested',
            emailStatus: 'not_enabled',
            followUpStatus: nextFollowUpStatus,
            arrivalVerificationStatus: nextVerificationStatus,
          }
        : null;

      // Important: Do NOT automatically change teacher-marked attendance status!
      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          attendance: cur.attendance.map((a) =>
            a.id === recordId
              ? {
                  ...a,
                  parentReply: clean,
                  parentReplyTime: timeLabel,
                  parentReplyOption: resolvedOption,
                  parentReportedArrival: isArrivalReport ? true : a.parentReportedArrival,
                  arrivalVerificationStatus: nextVerificationStatus,
                  updatedAt: nowIso,
                }
              : a
          ),
          notifications: [
            ...(staffNotif ? [{ ...staffNotif, createdAt: nowIso, updatedAt: nowIso }] : []),
            ...cur.notifications.map((n) =>
              linkedNotification && n.id === linkedNotification.id
                ? {
                    ...n,
                    read: true,
                    replyText: clean,
                    replyOption: resolvedOption,
                    repliedAt: timeLabel,
                    needsReply: false,
                    followUpStatus: nextFollowUpStatus,
                    arrivalVerificationStatus: nextVerificationStatus,
                    updatedAt: nowIso,
                  }
                : n
            ),
          ],
        }));
        addToast(
          'success',
          isArrivalReport
            ? 'Arrival reported — Teacher confirmation requested'
            : 'Reply sent to teacher & staff',
          isArrivalReport
            ? 'Attendance will only change after the teacher confirms arrival in class.'
            : `Recorded at ${timeLabel}`
        );
        return true;
      }

      try {
        await updateSubDoc(institute.id, 'attendance', recordId, {
          parentReply: clean,
          parentReplyTime: timeLabel,
          parentReplyOption: resolvedOption,
          parentReportedArrival: isArrivalReport,
          arrivalVerificationStatus: nextVerificationStatus,
        });
        if (linkedNotification) {
          await updateSubDoc(institute.id, 'notifications', linkedNotification.id, {
            read: true,
            replyText: clean,
            replyOption: resolvedOption,
            repliedAt: timeLabel,
            needsReply: false,
            followUpStatus: nextFollowUpStatus,
            arrivalVerificationStatus: nextVerificationStatus,
          });
        }
        if (staffNotif) {
          await createSubDoc<NotificationItem>(institute.id, 'notifications', staffNotif).catch(() => {});
        }
        addToast(
          'success',
          isArrivalReport
            ? 'Arrival reported — Teacher confirmation requested'
            : 'Reply sent to teacher & staff',
          isArrivalReport
            ? 'Attendance will only change after the teacher confirms arrival in class.'
            : `Recorded at ${timeLabel}`
        );
        return true;
      } catch {
        addToast('error', 'Could not send reply');
        return false;
      }
    },
    [institute, mergedAttendance, notifications, batches, students, isDemoMode, updateDemo, addToast]
  );

  // Leave Requests
  const submitLeaveRequest = useCallback(
    async (input: { studentId: string; fromDate: string; toDate: string; reason: string }) => {
      if (!institute) return false;
      const student = students.find((s) => s.id === input.studentId);
      if (!student) return false;
      const batch = batches.find((b) => b.id === student.batchId);

      const id = generateSafeId('lv');
      const payload: Omit<LeaveRequest, 'createdAt' | 'updatedAt'> = {
        id,
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        studentId: student.id,
        studentName: student.fullName,
        batchId: student.batchId,
        batchName: student.batchName,
        parentId: student.parentId,
        parentName: student.parentName,
        parentUid: student.parentUid,
        teacherUid: batch?.teacherUid || student.teacherUid || '',
        fromDate: input.fromDate,
        toDate: input.toDate,
        reason: sanitizeText(input.reason, SCHEMA_LIMITS.REASON_MAX),
        status: 'pending',
        reviewedByName: '',
        reviewNote: '',
      };

      if (isDemoMode) {
        const now = new Date().toISOString();
        updateDemo((cur) => ({
          ...cur,
          leaves: [{ ...payload, createdAt: now, updatedAt: now }, ...cur.leaves],
        }));
        addToast('success', 'Leave request submitted', `${student.fullName} (${input.fromDate})`);
        return true;
      }

      try {
        await createSubDoc<LeaveRequest>(institute.id, 'leaves', payload);
        addToast('success', 'Leave request submitted', `${student.fullName} (${input.fromDate})`);
        return true;
      } catch {
        addToast('error', 'Could not submit leave request');
        return false;
      }
    },
    [institute, students, batches, isDemoMode, updateDemo, addToast]
  );

  const reviewLeaveRequest = useCallback(
    async (
      leaveId: string,
      decision: Exclude<LeaveStatus, 'pending'>,
      reviewedByName: string,
      reviewNote: string
    ) => {
      if (!institute) return false;
      const leave = leaves.find((l) => l.id === leaveId);
      if (!leave) return false;

      const cleanReviewer = sanitizeText(reviewedByName, SCHEMA_LIMITS.FULL_NAME_MAX);
      const cleanNote = sanitizeText(reviewNote, SCHEMA_LIMITS.NOTE_MAX);
      const notif: Omit<NotificationItem, 'createdAt' | 'updatedAt'> = {
        id: generateSafeId('not'),
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        recipientRole: 'parent',
        recipientName: leave.parentName,
        parentId: leave.parentId,
        parentUid: leave.parentUid,
        teacherUid: leave.teacherUid,
        studentName: leave.studentName,
        title: `Leave ${decision === 'approved' ? 'Approved' : 'Declined'} — ${leave.studentName}`,
        message: sanitizeText(
          `Your leave request for ${leave.studentName} (${leave.fromDate} to ${leave.toDate}) was ${decision} by ${cleanReviewer}.${cleanNote ? ` Note: ${cleanNote}` : ''}`,
          SCHEMA_LIMITS.MESSAGE_MAX
        ),
        category: 'leave',
        read: false,
        replyText: '',
        needsReply: false,
      };

      if (isDemoMode) {
        const now = new Date().toISOString();
        updateDemo((cur) => ({
          ...cur,
          leaves: cur.leaves.map((l) =>
            l.id === leaveId
              ? { ...l, status: decision, reviewedByName: cleanReviewer, reviewNote: cleanNote, updatedAt: now }
              : l
          ),
          notifications: [{ ...notif, createdAt: now, updatedAt: now }, ...cur.notifications],
        }));
        addToast('success', decision === 'approved' ? 'Leave approved' : 'Leave declined', 'Parent has been informed.');
        return true;
      }

      try {
        await updateSubDoc(institute.id, 'leaves', leaveId, {
          status: decision,
          reviewedByName: cleanReviewer,
          reviewNote: cleanNote,
        });
        await createSubDoc<NotificationItem>(institute.id, 'notifications', notif);
        addToast('success', decision === 'approved' ? 'Leave approved' : 'Leave declined', 'Parent has been informed.');
        return true;
      } catch {
        addToast('error', 'Could not update leave request');
        return false;
      }
    },
    [institute, leaves, isDemoMode, updateDemo, addToast]
  );

  const deleteLeaveRequest = useCallback(
    async (leaveId: string) => {
      if (!institute) return false;
      if (isDemoMode) {
        updateDemo((cur) => ({ ...cur, leaves: cur.leaves.filter((l) => l.id !== leaveId) }));
        addToast('success', 'Leave request removed');
        return true;
      }
      try {
        await deleteSubDoc(institute.id, 'leaves', leaveId);
        addToast('success', 'Leave request removed');
        return true;
      } catch {
        addToast('error', 'Could not remove leave request');
        return false;
      }
    },
    [institute, isDemoMode, updateDemo, addToast]
  );

  // Notifications
  const sendNotification = useCallback(
    async (input: {
      recipientRole: AppRole;
      recipientName: string;
      parentId?: string;
      studentName?: string;
      title: string;
      message: string;
      category: NotificationCategory;
      needsReply: boolean;
    }) => {
      if (!institute) return false;
      const parent = parents.find((p) => p.id === input.parentId);
      const id = generateSafeId('not');
      const payload: Omit<NotificationItem, 'createdAt' | 'updatedAt'> = {
        id,
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        recipientRole: input.recipientRole,
        recipientName: sanitizeText(
          parent?.fullName || input.recipientName || 'All Parents',
          SCHEMA_LIMITS.FULL_NAME_MAX
        ),
        parentId: parent?.id || input.parentId || '',
        parentUid: parent?.linkedUid || '',
        teacherUid: '',
        studentName: sanitizeText(input.studentName || '', SCHEMA_LIMITS.FULL_NAME_MAX),
        title: sanitizeText(input.title, SCHEMA_LIMITS.TITLE_MAX),
        message: sanitizeText(input.message, SCHEMA_LIMITS.MESSAGE_MAX),
        category: input.category,
        read: false,
        replyText: '',
        needsReply: input.needsReply,
      };

      if (isDemoMode) {
        const now = new Date().toISOString();
        updateDemo((cur) => ({
          ...cur,
          notifications: [{ ...payload, createdAt: now, updatedAt: now }, ...cur.notifications],
        }));
        addToast('success', 'Message sent', payload.title);
        return true;
      }

      try {
        await createSubDoc<NotificationItem>(institute.id, 'notifications', payload);
        addToast('success', 'Message sent', payload.title);
        return true;
      } catch {
        addToast('error', 'Could not send message');
        return false;
      }
    },
    [institute, parents, isDemoMode, updateDemo, addToast]
  );

  const markNotificationRead = useCallback(
    async (notificationId: string) => {
      if (!institute) return false;
      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          notifications: cur.notifications.map((n) =>
            n.id === notificationId ? { ...n, read: true, updatedAt: new Date().toISOString() } : n
          ),
        }));
        return true;
      }
      try {
        await updateSubDoc(institute.id, 'notifications', notificationId, { read: true });
        return true;
      } catch {
        return false;
      }
    },
    [institute, isDemoMode, updateDemo]
  );

  const replyToNotification = useCallback(
    async (notificationId: string, replyText: string, replyOption?: ParentReplyOptionKey) => {
      if (!institute) return false;
      const clean = sanitizeText(replyText, SCHEMA_LIMITS.REPLY_MAX);
      if (!clean) return false;

      const targetNotif = notifications.find((n) => n.id === notificationId);
      if (!targetNotif) return false;

      // If this notification is linked to an attendance record, delegate to replyToAttendance so both stay in sync
      const linkedAttendance =
        (targetNotif.attendanceRecordId &&
          mergedAttendance.find((a) => a.id === targetNotif.attendanceRecordId)) ||
        mergedAttendance.find(
          (a) =>
            a.studentName === targetNotif.studentName &&
            a.date === getTodayISO()
        );

      if (linkedAttendance) {
        return replyToAttendance(linkedAttendance.id, clean, replyOption);
      }

      const timeLabel = getCurrentTimeLabel();
      const nowIso = new Date().toISOString();
      const isArrivalReport =
        replyOption === 'reached_coaching' ||
        clean.toLowerCase().includes('reached coaching');
      const resolvedOption: ParentReplyOptionKey =
        replyOption ||
        (isArrivalReport
          ? 'reached_coaching'
          : clean.toLowerCase().includes('on leave')
            ? 'on_leave'
            : clean.toLowerCase().includes('coming late')
              ? 'coming_late'
              : 'custom');

      const nextVerificationStatus = isArrivalReport
        ? ('pending_teacher_confirmation' as const)
        : ('none' as const);
      const nextFollowUpStatus = isArrivalReport
        ? ('verification_requested' as const)
        : ('parent_replied' as const);

      const staffNotif: Omit<NotificationItem, 'createdAt' | 'updatedAt'> = {
        id: generateSafeId('not'),
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        recipientRole: 'teacher',
        recipientName: institute.ownerName,
        parentId: targetNotif.parentId,
        parentUid: targetNotif.parentUid,
        teacherUid: targetNotif.teacherUid,
        studentId: targetNotif.studentId || '',
        studentName: targetNotif.studentName,
        batchId: targetNotif.batchId || '',
        batchName: targetNotif.batchName || '',
        batchStartTime: targetNotif.batchStartTime || '',
        attendanceRecordId: targetNotif.attendanceRecordId || '',
        parentPhone: targetNotif.parentPhone || '',
        title: isArrivalReport
          ? `Arrival Confirmation Requested — ${targetNotif.studentName}`
          : `Parent Replied — ${targetNotif.studentName || targetNotif.recipientName}`,
        message: isArrivalReport
          ? `${targetNotif.recipientName} replied "${clean}" at ${timeLabel}. Please confirm in class before changing the attendance record.`
          : `${targetNotif.recipientName} replied at ${timeLabel}: "${clean}"`,
        category: 'attendance',
        read: false,
        replyText: clean,
        replyOption: resolvedOption,
        repliedAt: timeLabel,
        needsReply: false,
        sentAtLabel: timeLabel,
        inAppStatus: 'delivered',
        pushStatus: institute.enablePushNotifications === false ? 'disabled' : 'delivered',
        whatsappStatus: 'not_requested',
        emailStatus: 'not_enabled',
        followUpStatus: nextFollowUpStatus,
        arrivalVerificationStatus: nextVerificationStatus,
      };

      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          notifications: [
            { ...staffNotif, createdAt: nowIso, updatedAt: nowIso },
            ...cur.notifications.map((n) =>
              n.id === notificationId
                ? {
                    ...n,
                    read: true,
                    replyText: clean,
                    replyOption: resolvedOption,
                    repliedAt: timeLabel,
                    needsReply: false,
                    followUpStatus: nextFollowUpStatus,
                    arrivalVerificationStatus: nextVerificationStatus,
                    updatedAt: nowIso,
                  }
                : n
            ),
          ],
        }));
        addToast(
          'success',
          isArrivalReport
            ? 'Arrival reported — Teacher confirmation requested'
            : 'Reply sent',
          isArrivalReport
            ? 'Teacher has been notified to confirm arrival in class.'
            : `Recorded at ${timeLabel}`
        );
        return true;
      }

      try {
        await updateSubDoc(institute.id, 'notifications', notificationId, {
          read: true,
          replyText: clean,
          replyOption: resolvedOption,
          repliedAt: timeLabel,
          needsReply: false,
          followUpStatus: nextFollowUpStatus,
          arrivalVerificationStatus: nextVerificationStatus,
        });
        await createSubDoc<NotificationItem>(institute.id, 'notifications', staffNotif).catch(() => {});
        addToast(
          'success',
          isArrivalReport
            ? 'Arrival reported — Teacher confirmation requested'
            : 'Reply sent',
          isArrivalReport
            ? 'Teacher has been notified to confirm arrival in class.'
            : `Recorded at ${timeLabel}`
        );
        return true;
      } catch {
        addToast('error', 'Could not send reply');
        return false;
      }
    },
    [institute, notifications, mergedAttendance, replyToAttendance, isDemoMode, updateDemo, addToast]
  );

  // Teacher / Staff verification when a parent reports "My child has reached coaching."
  const verifyParentReportedArrival = useCallback(
    async (input: {
      attendanceRecordId?: string;
      notificationId?: string;
      decision: 'confirm_present' | 'confirm_late' | 'keep_absent';
      verifiedByName: string;
      verifiedById?: string;
    }) => {
      if (!institute) return false;

      const targetNotif = input.notificationId
        ? notifications.find((n) => n.id === input.notificationId)
        : notifications.find(
            (n) =>
              n.attendanceRecordId === input.attendanceRecordId &&
              n.recipientRole === 'parent'
          );

      const targetAtt =
        (input.attendanceRecordId &&
          mergedAttendance.find((a) => a.id === input.attendanceRecordId)) ||
        (targetNotif?.attendanceRecordId &&
          mergedAttendance.find((a) => a.id === targetNotif.attendanceRecordId)) ||
        mergedAttendance.find(
          (a) =>
            targetNotif &&
            a.studentName === targetNotif.studentName &&
            a.date === getTodayISO()
        );

      const timeLabel = getCurrentTimeLabel();
      const nowIso = new Date().toISOString();
      const cleanVerifier = sanitizeText(input.verifiedByName, SCHEMA_LIMITS.FULL_NAME_MAX);
      const cleanVerifierId = sanitizeText(
        input.verifiedById || (activeRole === 'teacher' ? activeTeacherId : userProfile?.uid || 'owner'),
        SCHEMA_LIMITS.ID_MAX
      );

      const isConfirmedArrived =
        input.decision === 'confirm_present' || input.decision === 'confirm_late';
      const nextStatus: AttendanceStatus =
        input.decision === 'confirm_present'
          ? 'present'
          : input.decision === 'confirm_late'
            ? 'late'
            : 'absent';
      const nextVerificationStatus = isConfirmedArrived
        ? ('confirmed_present' as const)
        : ('kept_absent' as const);
      const nextFollowUpStatus = isConfirmedArrived
        ? ('verified_by_staff' as const)
        : ('followup_created' as const);

      const reasonText = isConfirmedArrived
        ? `Teacher/staff verified parent-reported arrival in class (${nextStatus.toUpperCase()})`
        : `Parent reported arrival, but teacher confirmed student has not reached class (kept ABSENT)`;

      const updatedAtt: AttendanceRecord | null = targetAtt
        ? {
            ...targetAtt,
            status: nextStatus,
            arrivalTime: isConfirmedArrived ? targetAtt.arrivalTime || timeLabel : '',
            note: sanitizeText(reasonText, SCHEMA_LIMITS.NOTE_MAX),
            previousStatus: targetAtt.status,
            lastCorrectedBy: isConfirmedArrived ? cleanVerifier : targetAtt.lastCorrectedBy,
            lastCorrectedById: isConfirmedArrived ? cleanVerifierId : targetAtt.lastCorrectedById,
            lastCorrectedAt: isConfirmedArrived ? `${getTodayISO()} ${timeLabel}` : targetAtt.lastCorrectedAt,
            lastCorrectionReason: isConfirmedArrived ? reasonText : targetAtt.lastCorrectionReason,
            correctionCount: isConfirmedArrived
              ? (targetAtt.correctionCount || 0) + 1
              : targetAtt.correctionCount || 0,
            correctionLog: isConfirmedArrived
              ? [
                  sanitizeText(
                    `${getTodayISO()} ${timeLabel} · ${cleanVerifier} (${cleanVerifierId}) verified parent arrival report: ${targetAtt.status.toUpperCase()} → ${nextStatus.toUpperCase()}`,
                    300
                  ),
                  ...(targetAtt.correctionLog || []),
                ].slice(0, 20)
              : targetAtt.correctionLog || [],
            arrivalVerificationStatus: nextVerificationStatus,
            updatedAt: nowIso,
          }
        : null;

      const studentName = targetAtt?.studentName || targetNotif?.studentName || 'Student';
      const batchName = targetAtt?.batchName || targetNotif?.batchName || 'Coaching Batch';
      const studentObj = students.find(
        (s) => s.id === targetAtt?.studentId || s.fullName === studentName
      );

      const urgentFollowUp: Omit<FollowUpTask, 'createdAt' | 'updatedAt'> | null =
        !isConfirmedArrived
          ? {
              id: generateSafeId('fu'),
              instituteId: institute.id,
              ownerUid: institute.ownerUid,
              studentId: targetAtt?.studentId || studentObj?.id || '',
              studentName,
              batchName,
              parentName: studentObj?.parentName || targetNotif?.recipientName || 'Parent',
              parentPhone: studentObj?.parentPhone || targetNotif?.parentPhone || '',
              parentUid: targetAtt?.parentUid || targetNotif?.parentUid || '',
              teacherId: activeRole === 'teacher' ? activeTeacherId : '',
              teacherName: cleanVerifier,
              teacherUid: targetAtt?.teacherUid || targetNotif?.teacherUid || '',
              reason: `Parent reported "${studentName} has reached coaching", but teacher confirmed student is not in classroom. Call parent urgently.`,
              status: 'open',
              outcomeNote: '',
              dueDate: getTodayISO(),
            }
          : null;

      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          attendance: updatedAtt
            ? cur.attendance.map((a) => (a.id === updatedAtt.id ? updatedAtt : a))
            : cur.attendance,
          notifications: cur.notifications.map((n) => {
            const matches =
              (input.notificationId && n.id === input.notificationId) ||
              (updatedAtt && n.attendanceRecordId === updatedAtt.id) ||
              (n.studentName === studentName &&
                n.arrivalVerificationStatus === 'pending_teacher_confirmation');
            return matches
              ? {
                  ...n,
                  arrivalVerificationStatus: nextVerificationStatus,
                  followUpStatus: nextFollowUpStatus,
                  updatedAt: nowIso,
                }
              : n;
          }),
          followups: urgentFollowUp
            ? [{ ...urgentFollowUp, createdAt: nowIso, updatedAt: nowIso }, ...cur.followups]
            : cur.followups,
        }));
        addToast(
          isConfirmedArrived ? 'success' : 'info',
          isConfirmedArrived
            ? `Confirmed ${studentName} as ${nextStatus.toUpperCase()}`
            : `${studentName} kept ABSENT — Follow-up task created`,
          reasonText
        );
        return true;
      }

      try {
        if (updatedAtt) {
          await updateSubDoc(institute.id, 'attendance', updatedAtt.id, {
            status: updatedAtt.status,
            arrivalTime: updatedAtt.arrivalTime,
            note: updatedAtt.note,
            previousStatus: updatedAtt.previousStatus || '',
            lastCorrectedBy: updatedAtt.lastCorrectedBy || '',
            lastCorrectedById: updatedAtt.lastCorrectedById || '',
            lastCorrectedAt: updatedAtt.lastCorrectedAt || '',
            lastCorrectionReason: updatedAtt.lastCorrectionReason || '',
            correctionCount: updatedAtt.correctionCount || 0,
            correctionLog: updatedAtt.correctionLog || [],
            arrivalVerificationStatus: nextVerificationStatus,
          });
        }
        const matchingNotifs = notifications.filter(
          (n) =>
            (input.notificationId && n.id === input.notificationId) ||
            (updatedAtt && n.attendanceRecordId === updatedAtt.id) ||
            (n.studentName === studentName &&
              n.arrivalVerificationStatus === 'pending_teacher_confirmation')
        );
        await Promise.all(
          matchingNotifs.map((n) =>
            updateSubDoc(institute.id, 'notifications', n.id, {
              arrivalVerificationStatus: nextVerificationStatus,
              followUpStatus: nextFollowUpStatus,
            })
          )
        );
        if (urgentFollowUp) {
          await createSubDoc<FollowUpTask>(institute.id, 'followups', urgentFollowUp);
        }
        addToast(
          isConfirmedArrived ? 'success' : 'info',
          isConfirmedArrived
            ? `Confirmed ${studentName} as ${nextStatus.toUpperCase()}`
            : `${studentName} kept ABSENT — Follow-up task created`,
          reasonText
        );
        return true;
      } catch {
        addToast('error', 'Could not complete arrival verification');
        return false;
      }
    },
    [
      institute,
      notifications,
      mergedAttendance,
      students,
      activeRole,
      activeTeacherId,
      userProfile?.uid,
      isDemoMode,
      updateDemo,
      addToast,
    ]
  );

  // Live deterministic calculation of unmarked students per batch & scheduled automation check
  const currentScheduledEval = useMemo(() => {
    if (!institute) {
      return {
        unmarkedBatchSummaries: [] as UnmarkedBatchSummary[],
        newTeacherReminders: [] as NotificationItem[],
        newParentReplyReminders: [] as NotificationItem[],
        newFollowUpTasks: [] as FollowUpTask[],
        updatedNotifications: [] as Array<{
          id: string;
          followUpStatus: NotificationItem['followUpStatus'];
          reminderSentAt?: string;
        }>,
      };
    }
    const todayStr = getTodayISO();
    const referenceEpoch =
      parseClassStartTimeToEpoch(todayStr, '11:59 PM') || 1800000000000;
    return evaluateScheduledAutomations({
      institute,
      dateStr: todayStr,
      nowEpoch: referenceEpoch,
      nowTimeLabel: 'Current Session',
      batches,
      students,
      parents,
      attendance: mergedAttendance,
      notifications,
      followUps: followups,
    });
  }, [institute, batches, students, parents, mergedAttendance, notifications, followups]);

  const runScheduledAutomationCheck = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!institute) return;
      const dateStr = getTodayISO();
      const nowEpoch = Date.now();
      const nowTimeLabel = getCurrentTimeLabel();

      let evalResult = evaluateScheduledAutomations({
        institute,
        dateStr,
        nowEpoch,
        nowTimeLabel,
        batches,
        students,
        parents,
        attendance: mergedAttendance,
        notifications,
        followUps: followups,
      });

      if (!isOffline) {
        try {
          const res = await fetch('/api/notifications/scheduled-check', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              institute,
              dateStr,
              nowEpoch,
              nowTimeLabel,
              batches,
              students,
              parents,
              attendance: mergedAttendance,
              notifications,
              followUps: followups,
            }),
          });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data.unmarkedBatchSummaries)) {
              evalResult = data;
            }
          }
        } catch {
          // Use local deterministic evaluation result if network call fails
        }
      }

      const totalGenerated =
        evalResult.newTeacherReminders.length +
        evalResult.newParentReplyReminders.length +
        evalResult.newFollowUpTasks.length;

      if (totalGenerated === 0 && evalResult.updatedNotifications.length === 0) {
        if (!options?.silent) {
          addToast(
            'info',
            'Scheduled check complete',
            `${evalResult.unmarkedBatchSummaries.length} active batch(es) have unmarked students today. All due reminders and follow-ups are up to date.`
          );
        }
        return;
      }

      const nowIso = new Date().toISOString();

      if (isDemoMode) {
        updateDemo((cur) => {
          const existingNotifIds = new Set(cur.notifications.map((n) => n.id));
          const existingFuIds = new Set(cur.followups.map((f) => f.id));

          const addedNotifs = [
            ...evalResult.newTeacherReminders,
            ...evalResult.newParentReplyReminders,
          ].filter((n) => !existingNotifIds.has(n.id));

          const addedFus = evalResult.newFollowUpTasks.filter((f) => !existingFuIds.has(f.id));
          const updateMap = new Map(evalResult.updatedNotifications.map((u) => [u.id, u]));

          return {
            ...cur,
            notifications: [
              ...addedNotifs,
              ...cur.notifications.map((n) => {
                const upd = updateMap.get(n.id);
                return upd
                  ? {
                      ...n,
                      followUpStatus: upd.followUpStatus || n.followUpStatus,
                      reminderSentAt: upd.reminderSentAt || n.reminderSentAt,
                      updatedAt: nowIso,
                    }
                  : n;
              }),
            ],
            followups: [...addedFus, ...cur.followups],
          };
        });
      } else {
        try {
          await Promise.all([
            ...evalResult.newTeacherReminders.map((n) => {
              const { createdAt: _c, updatedAt: _u, ...rest } = n;
              void _c;
              void _u;
              return createSubDoc<NotificationItem>(institute.id, 'notifications', rest);
            }),
            ...evalResult.newParentReplyReminders.map((n) => {
              const { createdAt: _c, updatedAt: _u, ...rest } = n;
              void _c;
              void _u;
              return createSubDoc<NotificationItem>(institute.id, 'notifications', rest);
            }),
            ...evalResult.newFollowUpTasks.map((f) => {
              const { createdAt: _c, updatedAt: _u, ...rest } = f;
              void _c;
              void _u;
              return createSubDoc<FollowUpTask>(institute.id, 'followups', rest);
            }),
            ...evalResult.updatedNotifications.map((u) =>
              updateSubDoc(institute.id, 'notifications', u.id, {
                followUpStatus: u.followUpStatus,
                reminderSentAt: u.reminderSentAt || nowTimeLabel,
              })
            ),
          ]);
        } catch {
          // Ignore write conflicts
        }
      }

      if (!options?.silent) {
        addToast(
          'success',
          'Scheduled timetable & follow-up check completed',
          `Generated ${evalResult.newTeacherReminders.length} teacher reminder(s), ${evalResult.newParentReplyReminders.length} parent reminder(s), and ${evalResult.newFollowUpTasks.length} staff follow-up task(s).`
        );
      }
    },
    [
      institute,
      batches,
      students,
      parents,
      mergedAttendance,
      notifications,
      followups,
      isOffline,
      isDemoMode,
      updateDemo,
      addToast,
    ]
  );

  const deleteNotification = useCallback(
    async (notificationId: string) => {
      if (!institute) return false;
      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          notifications: cur.notifications.filter((n) => n.id !== notificationId),
        }));
        addToast('success', 'Notification deleted');
        return true;
      }
      try {
        await deleteSubDoc(institute.id, 'notifications', notificationId);
        addToast('success', 'Notification deleted');
        return true;
      } catch {
        addToast('error', 'Could not delete notification');
        return false;
      }
    },
    [institute, isDemoMode, updateDemo, addToast]
  );

  // Follow-ups
  const saveFollowUp = useCallback(
    async (input: {
      id?: string;
      studentId: string;
      teacherId?: string;
      reason: string;
      status: FollowUpStatus;
      outcomeNote: string;
      dueDate: string;
    }) => {
      if (!institute) return false;
      const student = students.find((s) => s.id === input.studentId);
      const existingFu = followups.find((f) => f.id === input.id);
      const teacher = teachers.find((t) => t.id === (input.teacherId || existingFu?.teacherId));
      const id = input.id || generateSafeId('fu');

      if (!student && !existingFu) return false;

      const payload: Omit<FollowUpTask, 'createdAt' | 'updatedAt'> = {
        id,
        instituteId: institute.id,
        ownerUid: institute.ownerUid,
        studentId: student?.id || existingFu!.studentId,
        studentName: student?.fullName || existingFu!.studentName,
        batchName: student?.batchName || existingFu!.batchName,
        parentName: student?.parentName || existingFu!.parentName,
        parentPhone: student?.parentPhone || existingFu!.parentPhone,
        parentUid: student?.parentUid || existingFu!.parentUid,
        teacherId: teacher?.id || existingFu?.teacherId || '',
        teacherName: sanitizeText(
          teacher?.fullName || existingFu?.teacherName || institute.ownerName,
          SCHEMA_LIMITS.FULL_NAME_MAX
        ),
        teacherUid: teacher?.linkedUid || existingFu?.teacherUid || '',
        reason: sanitizeText(input.reason, SCHEMA_LIMITS.FOLLOWUP_REASON_MAX),
        status: input.status,
        outcomeNote: sanitizeText(input.outcomeNote, SCHEMA_LIMITS.REASON_MAX),
        dueDate: input.dueDate || getTodayISO(),
      };

      if (isDemoMode) {
        const now = new Date().toISOString();
        updateDemo((cur) => {
          const exists = cur.followups.some((f) => f.id === id);
          const next = exists
            ? cur.followups.map((f) => (f.id === id ? { ...f, ...payload, updatedAt: now } : f))
            : [{ ...payload, createdAt: now, updatedAt: now }, ...cur.followups];
          return { ...cur, followups: next };
        });
        addToast('success', input.id ? 'Follow-up updated' : 'Follow-up added');
        return true;
      }

      try {
        if (input.id) {
          await updateSubDoc(institute.id, 'followups', id, {
            status: payload.status,
            outcomeNote: payload.outcomeNote,
            dueDate: payload.dueDate,
            teacherId: payload.teacherId,
            teacherName: payload.teacherName,
            teacherUid: payload.teacherUid,
          });
        } else {
          await createSubDoc<FollowUpTask>(institute.id, 'followups', payload);
        }
        addToast('success', input.id ? 'Follow-up updated' : 'Follow-up added');
        return true;
      } catch {
        addToast('error', 'Could not save follow-up task');
        return false;
      }
    },
    [institute, students, teachers, followups, isDemoMode, updateDemo, addToast]
  );

  const deleteFollowUp = useCallback(
    async (followupId: string) => {
      if (!institute) return false;
      if (isDemoMode) {
        updateDemo((cur) => ({ ...cur, followups: cur.followups.filter((f) => f.id !== followupId) }));
        addToast('success', 'Follow-up removed');
        return true;
      }
      try {
        await deleteSubDoc(institute.id, 'followups', followupId);
        addToast('success', 'Follow-up removed');
        return true;
      } catch {
        addToast('error', 'Could not remove follow-up');
        return false;
      }
    },
    [institute, isDemoMode, updateDemo, addToast]
  );

  const updateOwnParentProfile = useCallback(
    async (input: {
      parentId: string;
      phone: string;
      preferredChannel: PreferredChannel;
      whatsappOptIn?: boolean;
    }) => {
      if (!institute) return false;
      const cleanPhone = sanitizeText(input.phone, SCHEMA_LIMITS.PHONE_MAX);
      if (isDemoMode) {
        updateDemo((cur) => ({
          ...cur,
          parents: cur.parents.map((p) =>
            p.id === input.parentId
              ? {
                  ...p,
                  phone: cleanPhone,
                  preferredChannel: input.preferredChannel,
                  whatsappOptIn:
                    input.whatsappOptIn !== undefined ? input.whatsappOptIn : p.whatsappOptIn,
                  updatedAt: new Date().toISOString(),
                }
              : p
          ),
        }));
        addToast('success', 'Profile & notification consent updated');
        return true;
      }
      try {
        await updateSubDoc(institute.id, 'parents', input.parentId, {
          phone: cleanPhone,
          preferredChannel: input.preferredChannel,
          ...(input.whatsappOptIn !== undefined ? { whatsappOptIn: input.whatsappOptIn } : {}),
        });
        addToast('success', 'Profile & notification consent updated');
        return true;
      } catch {
        addToast('error', 'Could not update profile');
        return false;
      }
    },
    [institute, isDemoMode, updateDemo, addToast]
  );

  const currentDemoAccount = useMemo<DemoAccountProfile | null>(() => {
    if (!isDemoMode) return null;
    if (activeRole === 'teacher') {
      const t = teachers.find((x) => x.id === activeTeacherId) || teachers[0];
      if (t) {
        return {
          id: `demo_teacher_${t.id}`,
          role: 'teacher',
          recordId: t.id,
          fullName: t.fullName,
          phone: t.phone,
          email: t.email,
          password: 'demo123',
          inviteCode: t.inviteCode || 'TCH-PRIYA1',
          subtitle: `Assigned batches only (${batches.filter((b) => b.teacherId === t.id).map((b) => b.name).join(', ') || 'None'})`,
        };
      }
    }
    if (activeRole === 'parent') {
      const p = parents.find((x) => x.id === activeParentId) || parents[0];
      if (p) {
        return {
          id: `demo_parent_${p.id}`,
          role: 'parent',
          recordId: p.id,
          fullName: p.fullName,
          phone: p.phone,
          email: p.email,
          password: 'demo123',
          inviteCode: p.inviteCode || 'PAR-SUNITA',
          subtitle: `Linked children only (${students.filter((s) => s.parentId === p.id).map((s) => s.fullName).join(', ') || 'None'})`,
        };
      }
    }
    return DEMO_ACCOUNTS.find((a) => a.role === activeRole) || DEMO_ACCOUNTS[0];
  }, [isDemoMode, activeRole, activeTeacherId, activeParentId, teachers, parents, batches, students]);

  const value = useMemo<AppContextValue>(
    () => ({
      authLoading,
      dataLoading,
      firebaseUser,
      userProfile,
      isDemoMode,
      isAuthenticated: Boolean(firebaseUser || isDemoMode),
      activeRole,
      setActiveRole,
      activeTeacherId,
      setActiveTeacherId,
      activeParentId,
      setActiveParentId,
      demoAccounts: DEMO_ACCOUNTS,
      currentDemoAccount,
      theme,
      toggleTheme,
      setThemeMode,
      toasts,
      addToast,
      dismissToast,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      claimInvitationAccount,
      sendResetEmail,
      enterDemoMode,
      resetDemoData,
      signOutAll,
      institute,
      batches,
      teachers,
      parents,
      students,
      attendance: mergedAttendance,
      leaves,
      notifications,
      followups,
      invitations,
      createInstitute,
      updateInstituteSettings,
      saveStudent,
      deleteStudent,
      transferStudentBatch,
      toggleStudentStatus,
      importStudentsBulk,
      saveParent,
      deleteParent,
      saveTeacher,
      deleteTeacher,
      saveBatch,
      deleteBatch,
      isOffline,
      simulatedOffline,
      setSimulatedOffline,
      pendingSyncCount: pendingSyncRecords.length,
      syncOfflineAttendance,
      saveBatchAttendance,
      correctAttendanceRecord,
      replyToAttendance,
      verifyParentReportedArrival,
      unmarkedBatchSummaries: currentScheduledEval.unmarkedBatchSummaries,
      runScheduledAutomationCheck,
      submitLeaveRequest,
      reviewLeaveRequest,
      deleteLeaveRequest,
      sendNotification,
      markNotificationRead,
      replyToNotification,
      deleteNotification,
      saveFollowUp,
      deleteFollowUp,
      updateOwnParentProfile,
    }),
    [
      authLoading,
      dataLoading,
      firebaseUser,
      userProfile,
      isDemoMode,
      activeRole,
      setActiveRole,
      activeTeacherId,
      activeParentId,
      currentDemoAccount,
      theme,
      toggleTheme,
      setThemeMode,
      toasts,
      addToast,
      dismissToast,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      claimInvitationAccount,
      sendResetEmail,
      enterDemoMode,
      resetDemoData,
      signOutAll,
      institute,
      batches,
      teachers,
      parents,
      students,
      mergedAttendance,
      leaves,
      notifications,
      followups,
      invitations,
      createInstitute,
      updateInstituteSettings,
      saveStudent,
      deleteStudent,
      transferStudentBatch,
      toggleStudentStatus,
      importStudentsBulk,
      saveParent,
      deleteParent,
      saveTeacher,
      deleteTeacher,
      saveBatch,
      deleteBatch,
      isOffline,
      simulatedOffline,
      setSimulatedOffline,
      pendingSyncRecords.length,
      syncOfflineAttendance,
      saveBatchAttendance,
      correctAttendanceRecord,
      replyToAttendance,
      verifyParentReportedArrival,
      currentScheduledEval.unmarkedBatchSummaries,
      runScheduledAutomationCheck,
      submitLeaveRequest,
      reviewLeaveRequest,
      deleteLeaveRequest,
      sendNotification,
      markNotificationRead,
      replyToNotification,
      deleteNotification,
      saveFollowUp,
      deleteFollowUp,
      updateOwnParentProfile,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
