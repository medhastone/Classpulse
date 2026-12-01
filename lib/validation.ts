/**
 * Validation constants and helpers synchronized verbatim with firebase-blueprint.json
 * and firestore.rules so outgoing writes strictly respect schema constraints.
 */

export const SCHEMA_LIMITS = {
  ID_MAX: 128,
  ID_PATTERN: /^[a-zA-Z0-9_\-]+$/,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  FULL_NAME_MIN: 2,
  FULL_NAME_MAX: 100,
  INSTITUTE_NAME_MIN: 2,
  INSTITUTE_NAME_MAX: 120,
  CITY_MIN: 2,
  CITY_MAX: 80,
  PHONE_MIN: 7,
  PHONE_MAX: 20,
  EMAIL_MAX: 150,
  ADDRESS_MAX: 250,
  SESSION_MIN: 4,
  SESSION_MAX: 30,
  ROLL_MAX: 30,
  CLASS_LEVEL_MAX: 50,
  SUBJECT_MAX: 80,
  SUBJECT_ITEM_MAX: 60,
  SUBJECTS_MAX_COUNT: 10,
  SCHEDULE_DAYS_MAX_COUNT: 7,
  ROOM_MAX: 40,
  TIME_MAX: 15,
  ARRIVAL_TIME_MAX: 20,
  NOTE_MAX: 300,
  REASON_MIN: 3,
  REASON_MAX: 400,
  FOLLOWUP_REASON_MAX: 300,
  TITLE_MIN: 2,
  TITLE_MAX: 140,
  MESSAGE_MIN: 2,
  MESSAGE_MAX: 500,
  REPLY_MAX: 300,
  RELATION_MIN: 2,
  RELATION_MAX: 40,
  INVITE_CODE_MIN: 4,
  INVITE_CODE_MAX: 20,
} as const;

export const WEEK_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function sanitizeText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function generateSafeId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  const raw = `${prefix}_${Date.now().toString(36)}_${randomPart}`;
  return raw.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, SCHEMA_LIMITS.ID_MAX);
}

export function generateInviteCode(role: 'teacher' | 'parent'): string {
  const prefix = role === 'teacher' ? 'TCH' : 'PAR';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let token = '';
  for (let i = 0; i < 6; i += 1) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `${prefix}-${token}`;
}

export function normalizePhoneDigits(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

/**
 * Converts a mobile number into a deterministic synthetic email address for Firebase Auth
 * when a user logs in or signs up using a mobile number without an email.
 */
export function phoneToAuthEmail(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  return `m${digits}@phone.classpulse.app`;
}

/**
 * Resolves either an email address or a mobile number identifier into an email suitable for Firebase Auth.
 */
export function resolveLoginIdentifier(identifier: string): {
  isPhone: boolean;
  authEmail: string;
  normalizedPhone: string;
  isValid: boolean;
} {
  const trimmed = identifier.trim();
  if (trimmed.includes('@')) {
    return {
      isPhone: false,
      authEmail: trimmed.toLowerCase(),
      normalizedPhone: '',
      isValid: isValidEmail(trimmed) && trimmed.length > 0,
    };
  }
  const digits = normalizePhoneDigits(trimmed);
  return {
    isPhone: true,
    authEmail: phoneToAuthEmail(trimmed),
    normalizedPhone: digits,
    isValid: digits.length >= 10 && digits.length <= 15,
  };
}

export function isValidIndianPhone(phone: string): boolean {
  const cleaned = phone.trim();
  if (!cleaned) return false;
  if (cleaned.length < SCHEMA_LIMITS.PHONE_MIN || cleaned.length > SCHEMA_LIMITS.PHONE_MAX) {
    return false;
  }
  if (!/^[0-9+\-\s()]+$/.test(cleaned)) return false;
  const digits = normalizePhoneDigits(cleaned);
  // Indian mobile numbers are 10 digits starting with 6, 7, 8, or 9,
  // optionally prefixed with '0' (11 digits) or '91' (12 digits).
  if (digits.length === 10) {
    return /^[6-9][0-9]{9}$/.test(digits);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return /^[6-9][0-9]{9}$/.test(digits.slice(1));
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return /^[6-9][0-9]{9}$/.test(digits.slice(2));
  }
  return false;
}

export function formatIndianPhone(phone: string): string {
  const digits = normalizePhoneDigits(phone);
  const last10 = digits.length >= 10 ? digits.slice(-10) : digits;
  if (last10.length === 10 && /^[6-9]/.test(last10)) {
    return `+91 ${last10.slice(0, 5)} ${last10.slice(5)}`;
  }
  return phone.trim().slice(0, SCHEMA_LIMITS.PHONE_MAX);
}

export function isValidPhone(phone: string): boolean {
  if (isValidIndianPhone(phone)) return true;
  const cleaned = phone.trim();
  if (cleaned.length < SCHEMA_LIMITS.PHONE_MIN || cleaned.length > SCHEMA_LIMITS.PHONE_MAX) {
    return false;
  }
  const digits = normalizePhoneDigits(cleaned);
  if (digits.length < 10 || digits.length > 15) return false;
  return /^[0-9+\-\s()]+$/.test(cleaned);
}

export function generateNextStudentId(
  existingRollNumbers: string[],
  instituteName = 'ClassPulse'
): string {
  const words = instituteName
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const prefix =
    words.length >= 2
      ? `${words[0][0] || 'C'}${words[1][0] || 'P'}`.toUpperCase()
      : (words[0]?.slice(0, 2) || 'ST').toUpperCase();

  let maxNum = 100;
  for (const roll of existingRollNumbers) {
    const match = roll.match(/(\d+)$/);
    if (match) {
      const val = parseInt(match[1], 10);
      if (!Number.isNaN(val) && val > maxNum && val < 999999) {
        maxNum = val;
      }
    }
  }
  return `${prefix}-${maxNum + 1}`;
}

export function findDuplicateStudent(
  existingStudents: Array<{
    id?: string;
    fullName: string;
    rollNumber: string;
    parentPhone: string;
  }>,
  candidate: {
    id?: string;
    fullName: string;
    rollNumber: string;
    parentPhone: string;
  }
): {
  isDuplicate: boolean;
  reason?: string;
  matchedStudentName?: string;
  matchedRollNumber?: string;
} {
  const candName = candidate.fullName.trim().toLowerCase().replace(/\s+/g, ' ');
  const candRoll = candidate.rollNumber.trim().toLowerCase();
  const candPhone10 = normalizePhoneDigits(candidate.parentPhone).slice(-10);

  for (const stu of existingStudents) {
    if (candidate.id && stu.id === candidate.id) continue;

    const stuRoll = stu.rollNumber.trim().toLowerCase();
    if (candRoll && stuRoll && candRoll === stuRoll) {
      return {
        isDuplicate: true,
        reason: `Student ID "${stu.rollNumber}" is already assigned to ${stu.fullName}.`,
        matchedStudentName: stu.fullName,
        matchedRollNumber: stu.rollNumber,
      };
    }

    const stuName = stu.fullName.trim().toLowerCase().replace(/\s+/g, ' ');
    const stuPhone10 = normalizePhoneDigits(stu.parentPhone).slice(-10);
    if (
      candName.length >= 2 &&
      candName === stuName &&
      candPhone10.length === 10 &&
      candPhone10 === stuPhone10
    ) {
      return {
        isDuplicate: true,
        reason: `A student named "${stu.fullName}" with parent mobile ${stu.parentPhone} already exists (ID: ${stu.rollNumber}).`,
        matchedStudentName: stu.fullName,
        matchedRollNumber: stu.rollNumber,
      };
    }
  }

  return { isDuplicate: false };
}

export function isValidEmail(email: string): boolean {
  const cleaned = email.trim();
  if (!cleaned) return true;
  if (cleaned.length > SCHEMA_LIMITS.EMAIL_MAX) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleaned);
}

export function isValidDateString(val: string): boolean {
  return SCHEMA_LIMITS.DATE_PATTERN.test(val);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateISO(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getCurrentTimeLabel(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getTodayShortWeekday(): string {
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return days[new Date().getDay()];
}

export function formatReadableDate(iso: string): string {
  if (!iso || !isValidDateString(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
