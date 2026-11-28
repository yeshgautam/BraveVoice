// The persisted "who is signed in on this device" — this is what makes login stick across restarts.
// Stored in the app_identity key/value table (same place as the rest of device identity). A child
// session also points the sync pipeline's studentCode / classCode at the linked student so gameplay
// data is tagged correctly.

import { Account, getAccountById, getStudentById, Student } from '@/lib/accounts/store';
import { getIdentityValue, setIdentityValue } from '@/lib/session-sync/database';

export type SessionRole = 'child' | 'parent' | 'therapist';
export type Session =
  | { role: 'parent' | 'therapist'; account: Account }
  | { role: 'child'; studentId: string | null; student: Student | null };

const K_ROLE = 'sessionRole';
const K_ACCT = 'sessionAccountId';
const K_STU = 'sessionStudentId';
const K_PERSIST = 'sessionPersistent';

/** The current signed-in session, or null to show onboarding. */
export function getSession(): Session | null {
  const role = (getIdentityValue(K_ROLE) || '') as SessionRole | '';
  if (!role) return null;
  if (role === 'child') {
    const sid = getIdentityValue(K_STU) || '';
    return { role: 'child', studentId: sid || null, student: sid ? getStudentById(sid) : null };
  }
  const aid = getIdentityValue(K_ACCT) || '';
  const account = aid ? getAccountById(aid) : null;
  if (!account) return null; // dangling session → treat as logged out
  return { role, account };
}

/** Sign in a parent/therapist account. When `remember` is false the session is dropped on the next
 *  cold start (see sessionIsPersistent + app/index.tsx) rather than kept across app restarts. */
export function signInAccount(account: Account, remember = true): void {
  setIdentityValue(K_ROLE, account.role);
  setIdentityValue(K_ACCT, account.id);
  setIdentityValue(K_STU, '');
  setIdentityValue(K_PERSIST, remember ? '1' : '0');
}

/** False only when the signed-in user unchecked "Remember me" — the app should then start fresh. */
export function sessionIsPersistent(): boolean {
  return getIdentityValue(K_PERSIST) !== '0';
}

/** Sign in as a child, optionally bound to a specific student record. Also points the sync
 *  pipeline's studentCode/classCode at that student so progress is tagged to them. */
export function signInChild(student: Student | null): void {
  setIdentityValue(K_ROLE, 'child');
  setIdentityValue(K_ACCT, '');
  setIdentityValue(K_STU, student?.id ?? '');
  setIdentityValue(K_PERSIST, '1');
  if (student) {
    setIdentityValue('studentCode', student.studentCode);
    if (student.classCode) setIdentityValue('classCode', student.classCode);
  }
}

export function signOut(): void {
  setIdentityValue(K_ROLE, '');
  setIdentityValue(K_ACCT, '');
  setIdentityValue(K_STU, '');
  setIdentityValue(K_PERSIST, '');
  // Also clear the child sync tags so a later sign-in doesn't inherit the last student's code.
  setIdentityValue('studentCode', '');
  setIdentityValue('classCode', '');
}

/** The signed-in child's student id, or null. Lets child settings re-link a class code. */
export function currentStudentId(): string | null {
  const s = getSession();
  return s?.role === 'child' ? s.studentId : null;
}
