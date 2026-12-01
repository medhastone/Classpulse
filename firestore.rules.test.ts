/**
 * Phase 0 Security Test Specification for ClassPulse Firestore Rules.
 * Verifies all "Dirty Dozen" adversarial payloads are rejected (PERMISSION_DENIED)
 * when executed against the Firebase Rules Emulator.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: {
    uid: string;
    email: string;
    emailVerified: boolean;
  };
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedByPillar: string;
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on User Profile',
    operation: 'create',
    path: '/users/user-a',
    actor: { uid: 'user-a', email: 'a@example.com', emailVerified: true },
    payload: {
      uid: 'user-a',
      fullName: 'Aarav',
      email: 'a@example.com',
      phone: '9876543210',
      role: 'owner',
      instituteId: '',
      theme: 'light',
      isAdmin: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 (Validation Blueprints hasOnly)',
  },
  {
    id: 2,
    name: 'Cross-Tenant Student Creation',
    operation: 'create',
    path: '/institutes/inst-a/students/stu-1',
    actor: { uid: 'attacker-uid', email: 'x@example.com', emailVerified: true },
    payload: { id: 'stu-1', instituteId: 'inst-a', ownerUid: 'attacker-uid' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 1 (Master Gate)',
  },
  {
    id: 3,
    name: 'Orphaned Subcollection Write',
    operation: 'create',
    path: '/institutes/missing-inst/batches/b-1',
    actor: { uid: 'user-a', email: 'a@example.com', emailVerified: true },
    payload: { id: 'b-1', instituteId: 'missing-inst', ownerUid: 'user-a' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 7 (Global Consistency Invariant)',
  },
  {
    id: 4,
    name: 'ID Poisoning with Special Characters',
    operation: 'create',
    path: '/institutes/inst-a/students/bad$$id..poison',
    actor: { uid: 'owner-a', email: 'owner@example.com', emailVerified: true },
    payload: { id: 'bad$$id..poison', instituteId: 'inst-a', ownerUid: 'owner-a' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 3 (Path Variable Hardening)',
  },
  {
    id: 5,
    name: 'Timestamp Forgery',
    operation: 'create',
    path: '/institutes/inst-a/attendance/att-1',
    actor: { uid: 'owner-a', email: 'owner@example.com', emailVerified: true },
    payload: { id: 'att-1', createdAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Temporal Integrity (request.time)',
  },
  {
    id: 6,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/institutes/inst-b',
    actor: { uid: 'unverified-u', email: 'u@example.com', emailVerified: false },
    payload: { id: 'inst-b', ownerUid: 'unverified-u', name: 'Test Institute' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Verified Users Mandate',
  },
  {
    id: 7,
    name: 'Owner Hijacking Update',
    operation: 'update',
    path: '/institutes/inst-a/batches/b-1',
    actor: { uid: 'owner-a', email: 'owner@example.com', emailVerified: true },
    payload: { ownerUid: 'other-uid' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Immortal Field Rule & Action-Based Update',
  },
  {
    id: 8,
    name: 'PII Blanket Read on Another User',
    operation: 'get',
    path: '/users/victim-uid',
    actor: { uid: 'attacker-uid', email: 'x@example.com', emailVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 6 (PII Isolation)',
  },
  {
    id: 9,
    name: 'Unscoped List Scrape on Students',
    operation: 'list',
    path: '/institutes/inst-a/students',
    actor: { uid: 'outsider-uid', email: 'o@example.com', emailVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 8 (Secure List Queries)',
  },
  {
    id: 10,
    name: 'Value Poisoning on Attendance Status Update',
    operation: 'update',
    path: '/institutes/inst-a/attendance/att-1',
    actor: { uid: 'owner-a', email: 'owner@example.com', emailVerified: true },
    payload: { status: 'invalid-enum-value' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 (Anti-Update-Gap)',
  },
  {
    id: 11,
    name: 'Array Exhaustion in Batch Schedule Days',
    operation: 'create',
    path: '/institutes/inst-a/batches/b-2',
    actor: { uid: 'owner-a', email: 'owner@example.com', emailVerified: true },
    payload: { scheduleDays: Array.from({ length: 20 }, () => 'Mon') },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 5 (Total Array Guarding)',
  },
  {
    id: 12,
    name: 'Terminal Leave Request Re-Mutation by Teacher',
    operation: 'update',
    path: '/institutes/inst-a/leaves/leave-1',
    actor: { uid: 'teacher-a', email: 't@example.com', emailVerified: true },
    payload: { status: 'rejected' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Terminal State Locking',
  },
];
