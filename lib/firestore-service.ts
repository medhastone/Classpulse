import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import type {
  AttendanceRecord,
  Batch,
  FollowUpTask,
  Institute,
  Invitation,
  LeaveRequest,
  NotificationItem,
  ParentRecord,
  Student,
  Teacher,
  UserProfile,
} from '@/lib/types';

function serializeDoc<T>(data: Record<string, unknown>): T {
  const out: Record<string, unknown> = { ...data };
  for (const key of ['createdAt', 'updatedAt']) {
    const val = out[key];
    if (val instanceof Timestamp) {
      out[key] = val.toDate().toISOString();
    }
  }
  return out as T;
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    return serializeDoc<UserProfile>(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserProfile(profile: Omit<UserProfile, 'createdAt' | 'updatedAt'>): Promise<void> {
  const path = `users/${profile.uid}`;
  try {
    await setDoc(doc(db, 'users', profile.uid), {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<
    Pick<
      UserProfile,
      'fullName' | 'phone' | 'role' | 'instituteId' | 'linkedRecordId' | 'inviteCode' | 'theme'
    >
  >
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function getInvitationByCode(code: string): Promise<Invitation | null> {
  const normalizedCode = code.trim().toUpperCase();
  const path = `invitations/${normalizedCode}`;
  try {
    const snap = await getDoc(doc(db, 'invitations', normalizedCode));
    if (!snap.exists()) return null;
    return serializeDoc<Invitation>(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createInvitationDoc(
  invitation: Omit<Invitation, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const normalizedCode = invitation.code.trim().toUpperCase();
  const path = `invitations/${normalizedCode}`;
  try {
    await setDoc(doc(db, 'invitations', normalizedCode), {
      ...invitation,
      code: normalizedCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInvitationDoc(
  code: string,
  updates: Partial<
    Pick<
      Invitation,
      'fullName' | 'phone' | 'email' | 'status' | 'claimedUid'
    >
  >
): Promise<void> {
  const normalizedCode = code.trim().toUpperCase();
  const path = `invitations/${normalizedCode}`;
  try {
    await updateDoc(doc(db, 'invitations', normalizedCode), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInvitationDoc(code: string): Promise<void> {
  const normalizedCode = code.trim().toUpperCase();
  if (!normalizedCode) return;
  const path = `invitations/${normalizedCode}`;
  try {
    await deleteDoc(doc(db, 'invitations', normalizedCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeOwnerInvitations(
  ownerUid: string,
  onData: (items: Invitation[]) => void
): Unsubscribe {
  const path = 'invitations';
  const q = query(collection(db, 'invitations'), where('ownerUid', '==', ownerUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => serializeDoc<Invitation>(d.data()));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function getOwnerInstitute(ownerUid: string): Promise<Institute | null> {
  const path = 'institutes';
  try {
    const q = query(collection(db, 'institutes'), where('ownerUid', '==', ownerUid));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    return serializeDoc<Institute>(snap.docs[0].data());
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getInstituteById(instituteId: string): Promise<Institute | null> {
  const path = `institutes/${instituteId}`;
  try {
    const snap = await getDoc(doc(db, 'institutes', instituteId));
    if (!snap.exists()) return null;
    return serializeDoc<Institute>(snap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createInstituteDoc(
  institute: Omit<Institute, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `institutes/${institute.id}`;
  try {
    await setDoc(doc(db, 'institutes', institute.id), {
      ...institute,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInstituteDoc(
  instituteId: string,
  updates: Partial<
    Pick<
      Institute,
      | 'name'
      | 'city'
      | 'phone'
      | 'address'
      | 'ownerName'
      | 'academicSession'
      | 'notifyOnAbsent'
      | 'notifyOnLate'
      | 'dailySummaryTime'
    >
  >
): Promise<void> {
  const path = `institutes/${instituteId}`;
  try {
    await updateDoc(doc(db, 'institutes', instituteId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export type ScopeFilterField = 'ownerUid' | 'teacherUid' | 'parentUid' | 'linkedUid';

export function subscribeSubcollection<T>(
  instituteId: string,
  subName: string,
  ownerUid: string,
  onData: (items: T[]) => void,
  filter?: { field: ScopeFilterField; value: string }
): Unsubscribe {
  const path = `institutes/${instituteId}/${subName}`;
  const filterField = filter?.field || 'ownerUid';
  const filterValue = filter?.value || ownerUid;
  const q = query(
    collection(db, 'institutes', instituteId, subName),
    where(filterField, '==', filterValue)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => serializeDoc<T>(d.data()));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createSubDoc<T extends { id: string }>(
  instituteId: string,
  subName: string,
  data: Omit<T, 'createdAt' | 'updatedAt'>
): Promise<void> {
  const path = `institutes/${instituteId}/${subName}/${data.id}`;
  try {
    await setDoc(doc(db, 'institutes', instituteId, subName, data.id), {
      ...data,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSubDoc(
  instituteId: string,
  subName: string,
  docId: string,
  updates: Record<string, unknown>
): Promise<void> {
  const path = `institutes/${instituteId}/${subName}/${docId}`;
  try {
    await updateDoc(doc(db, 'institutes', instituteId, subName, docId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSubDoc(
  instituteId: string,
  subName: string,
  docId: string
): Promise<void> {
  const path = `institutes/${instituteId}/${subName}/${docId}`;
  try {
    await deleteDoc(doc(db, 'institutes', instituteId, subName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type SubcollectionTypes = {
  batches: Batch;
  teachers: Teacher;
  parents: ParentRecord;
  students: Student;
  attendance: AttendanceRecord;
  leaves: LeaveRequest;
  notifications: NotificationItem;
  followups: FollowUpTask;
};
