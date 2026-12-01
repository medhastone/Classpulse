# ClassPulse Firestore Security Specification

## 1. Data Invariants
1. **Master Gate Isolation**: Every subcollection document (`batches`, `teachers`, `parents`, `students`, `attendance`, `leaves`, `notifications`, `followups`) MUST belong to an existing parent `/institutes/{instituteId}` document whose `ownerUid` matches `data.ownerUid`.
2. **PII Isolation**: `/users/{userId}` and `/institutes/{instituteId}/parents/{parentId}` contain phone numbers and email addresses. Only the document owner (`userId == request.auth.uid`), the institute owner (`ownerUid == request.auth.uid`), or explicitly linked `parentUid`/`teacherUid` may read them.
3. **Zero Self-Assigned Admin Privileges**: Users cannot write to `/admins/{uid}` or set an admin role in `/users/{userId}`.
4. **Immutable Ownership & Timestamps**: `ownerUid`, `instituteId`, `id`, and `createdAt` can never be mutated after document creation. `createdAt` and `updatedAt` must strictly match `request.time`.
5. **Terminal State Locking**: Once a leave request reaches `approved` or `rejected`, non-admin teachers and parents cannot mutate its status or fields.
6. **Secure List Queries**: Every `allow list` evaluates `resource.data` directly against `request.auth.uid` with zero `get()`/`exists()` calls.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Shadow Field Injection on User Profile**: `{ "uid": "u1", ..., "isAdmin": true }` -> Rejected by `hasOnly()`.
2. **Cross-Tenant Student Creation**: Creating `/institutes/instA/students/s1` while authenticated as `ownerB` -> Rejected by Master Gate (`isInstituteOwner`).
3. **Orphaned Subcollection Write**: Creating `/institutes/nonexistent_inst/batches/b1` -> Rejected by `exists(/institutes/nonexistent_inst)`.
4. **ID Poisoning**: Creating `/institutes/instA/students/invalid$id..with..1500chars` -> Rejected by `isValidId()`.
5. **Timestamp Forgery**: Creating an attendance record with `createdAt: Timestamp(2020-01-01)` instead of `request.time` -> Rejected by Temporal Integrity check.
6. **Unverified Email Write**: Authenticated user with `email_verified: false` trying to create an institute -> Rejected by `isVerifiedUser()`.
7. **Owner Hijacking Update**: Updating a batch to change `ownerUid` to attacker UID -> Rejected by `affectedKeys().hasOnly(...)` and immutability gate.
8. **PII Blanket Read**: Authenticated non-owner calling `get(/users/otherUid)` or `get(/institutes/instA/parents/p1)` -> Rejected by owner/linked UID check.
9. **Client-Delegated List Scrape**: Calling `list(/institutes/instA/students)` without filtering to caller's `ownerUid`/`teacherUid`/`parentUid` -> Rejected by `allow list` checking `resource.data`.
10. **Value Poisoning on Update**: Updating `attendance.status` to `"excused_forever"` or a 10KB string -> Rejected by `isValidAttendanceRecord(incoming())`.
11. **Array Exhaustion**: Creating a batch with 50 items in `scheduleDays` -> Rejected by `scheduleDays.size() <= 7`.
12. **Terminal Leave Re-Mutation**: A teacher attempting to overwrite an already `approved` leave request -> Rejected by terminal state guard.
