// A sample therapist + parent + student, seeded once so the whole parent↔therapist↔child linkage
// can be seen on a single device for testing. Credentials are intentionally simple and shown in the
// app (see the sign-in screen hint / therapist dashboard).

import { countAccounts, createAccount, createStudent } from '@/lib/accounts/store';

export const SAMPLE = {
  therapist: { username: 'rivera', password: 'bravevoice', displayName: 'Ms. Rivera' },
  parent: { username: 'parent', password: 'bravevoice', displayName: "Sam's grown-up" },
  student: { name: 'Sam', age: 7 },
};

/** Create the sample accounts + linked student on first run. Idempotent. */
export function seedSampleIfEmpty(): void {
  if (countAccounts() > 0) return;
  const therapist = createAccount({
    role: 'therapist',
    username: SAMPLE.therapist.username,
    password: SAMPLE.therapist.password,
    displayName: SAMPLE.therapist.displayName,
  });
  const parent = createAccount({
    role: 'parent',
    username: SAMPLE.parent.username,
    password: SAMPLE.parent.password,
    displayName: SAMPLE.parent.displayName,
  });
  createStudent({
    name: SAMPLE.student.name,
    age: SAMPLE.student.age,
    therapistAccountId: therapist.id,
    classCode: therapist.classCode,
    parentAccountId: parent.id,
  });
}
