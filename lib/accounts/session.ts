// The persisted "who is signed in on this device", now cloud-backed. Parents/therapists authenticate
// with Supabase (lib/accounts/cloud.ts); their profile is cached here in the identity KV so routing
// and screens can read it synchronously without a round-trip. Students sign in with a code and we
// cache their student record. Supabase's own auth token is persisted separately by the client.

import type { Account, Student } from '@/lib/accounts/store';
import { cloudSignOut, type CloudProfile } from '@/lib/accounts/cloud';
import { getIdentityValue, setIdentityValue } from '@/lib/session-sync/database';

export type SessionRole = 'child' | 'parent' | 'therapist';
export type Session =
  | { role: 'parent' | 'therapist'; account: Account }
  | { role: 'child'; studentId: string | null; student: Student | null };

const K_ROLE = 'sessionRole';
const K_ACCT = 'sessionAccountId';
const K_STU = 'sessionStudentId';
const K_PERSIST = 'sessionPersistent';
// Cached profile/student fields (so getSession needs no DB or network).
const K_NAME = 'sessionDisplayName';
const K_USER = 'sessionUsername';
const K_CLASS = 'sessionClassCode';
const K_TNUM = 'sessionTeacherNumber';
const K_SNAME = 'sessionStudentName';

/** The current signed-in session, rebuilt from the cached identity values. */
export function getSession(): Session | null {
  const role = (getIdentityValue(K_ROLE) || '') as SessionRole | '';
  if (!role) return null;
  if (role === 'child') {
    const sid = getIdentityValue(K_STU) || '';
    const code = getIdentityValue('studentCode') || '';
    if (!sid && !code) return { role: 'child', studentId: null, student: null };
    const student: Student = {
      id: sid,
      studentCode: code,
      name: getIdentityValue(K_SNAME) || 'Me',
      age: null,
      classCode: getIdentityValue(K_CLASS) || null,
      parentAccountId: null,
      therapistAccountId: null,
      username: null,
      mustChangePassword: false,
      createdAt: '',
    };
    return { role: 'child', studentId: sid || null, student };
  }
  const aid = getIdentityValue(K_ACCT) || '';
  if (!aid) return null;
  const tnum = getIdentityValue(K_TNUM);
  const account: Account = {
    id: aid,
    role,
    username: getIdentityValue(K_USER) || '',
    displayName: getIdentityValue(K_NAME) || '',
    classCode: getIdentityValue(K_CLASS) || null,
    teacherNumber: tnum ? Number(tnum) : null,
    createdAt: '',
  };
  return { role, account };
}

/** Sign in a cloud therapist/parent profile — cache it for routing. When `remember` is false the
 *  session is dropped on the next cold start (see sessionIsPersistent + app/index.tsx). */
export function signInCloudProfile(p: CloudProfile, remember = true): void {
  setIdentityValue(K_ROLE, p.role);
  setIdentityValue(K_ACCT, p.id);
  setIdentityValue(K_STU, '');
  setIdentityValue(K_NAME, p.displayName);
  setIdentityValue(K_USER, p.username);
  setIdentityValue(K_CLASS, p.classCode ?? '');
  setIdentityValue(K_TNUM, p.teacherNumber != null ? String(p.teacherNumber) : '');
  setIdentityValue(K_PERSIST, remember ? '1' : '0');
}

/** Sign in a student by their looked-up record (code-based). Tags the sync pipeline with the code. */
export function signInCloudStudent(s: { id: string; name: string; studentCode: string; classCode: string | null }): void {
  setIdentityValue(K_ROLE, 'child');
  setIdentityValue(K_ACCT, '');
  setIdentityValue(K_STU, s.id);
  setIdentityValue(K_SNAME, s.name);
  setIdentityValue(K_PERSIST, '1');
  setIdentityValue('studentCode', s.studentCode);
  setIdentityValue(K_CLASS, s.classCode ?? '');
  if (s.classCode) setIdentityValue('classCode', s.classCode);
}

/** False only when the signed-in user unchecked "Remember me" — the app should then start fresh. */
export function sessionIsPersistent(): boolean {
  return getIdentityValue(K_PERSIST) !== '0';
}

/** The signed-in child's student id (local id), or null. */
export function currentStudentId(): string | null {
  const s = getSession();
  return s?.role === 'child' ? s.studentId : null;
}

/** The signed-in child's student code (the real key for cloud sync), or null. */
export function currentStudentCode(): string | null {
  return getIdentityValue('studentCode') || null;
}

export function signOut(): void {
  for (const k of [K_ROLE, K_ACCT, K_STU, K_PERSIST, K_NAME, K_USER, K_CLASS, K_TNUM, K_SNAME, 'studentCode', 'classCode']) {
    setIdentityValue(k, '');
  }
  // Also drop the Supabase auth session so the next person signs in cleanly (not left on the old
  // account's token). Fire-and-forget — the local session above is what the app routes on.
  void cloudSignOut();
}
