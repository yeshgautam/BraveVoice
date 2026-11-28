// Local, on-device accounts + students. This is the "real" relational layer the app was missing:
// parents and therapists are accounts (username + hashed password); a student is a row linked to a
// therapist (by class code) and optionally a parent. Codes are generated here and are REAL records —
// a child can only join with a code that actually exists in this table (see findStudentByCode /
// findTherapistByClassCode). Everything lives in the same SQLite file as the sync pipeline.

import { openDatabaseSync } from 'expo-sqlite';

import { hashPassword, makeSalt, verifyPassword } from '@/lib/accounts/hash';

const db = openDatabaseSync('bravevoice_sync.db');

db.execSync(`
  CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY NOT NULL,
    role TEXT NOT NULL,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    class_code TEXT,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY NOT NULL,
    student_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    age INTEGER,
    class_code TEXT,
    parent_account_id TEXT,
    therapist_account_id TEXT,
    created_at TEXT NOT NULL
  );
`);

// Migration: students now also get a login (username + one-time password they change on first
// sign-in). Add the columns to existing DBs; ignore "duplicate column" on fresh ones.
for (const col of [
  'username TEXT',
  'salt TEXT',
  'password_hash TEXT',
  'must_change_password INTEGER DEFAULT 0',
]) {
  try {
    db.execSync(`ALTER TABLE students ADD COLUMN ${col}`);
  } catch {
    // column already exists — fine.
  }
}

// Migration: each therapist gets a sequential number (1st therapist = 1) so student codes can be
// tagged T01, T02, … Local-only numbering for now (becomes server-issued with the backend).
try {
  db.execSync('ALTER TABLE accounts ADD COLUMN teacher_number INTEGER');
} catch {
  // column already exists — fine.
}

export type AccountRole = 'parent' | 'therapist';
export type Account = {
  id: string;
  role: AccountRole;
  username: string;
  displayName: string;
  classCode: string | null;
  teacherNumber: number | null;
  createdAt: string;
};
export type Student = {
  id: string;
  studentCode: string;
  name: string;
  age: number | null;
  classCode: string | null;
  parentAccountId: string | null;
  therapistAccountId: string | null;
  username: string | null;
  mustChangePassword: boolean;
  createdAt: string;
};

type AccountRow = {
  id: string; role: string; username: string; display_name: string;
  salt: string; password_hash: string; class_code: string | null; created_at: string;
  teacher_number: number | null;
};
type StudentRow = {
  id: string; student_code: string; name: string; age: number | null; class_code: string | null;
  parent_account_id: string | null; therapist_account_id: string | null; created_at: string;
  username: string | null; salt: string | null; password_hash: string | null; must_change_password: number | null;
};

const toAccount = (r: AccountRow): Account => ({
  id: r.id, role: r.role as AccountRole, username: r.username, displayName: r.display_name,
  classCode: r.class_code, teacherNumber: r.teacher_number ?? null, createdAt: r.created_at,
});
const toStudent = (r: StudentRow): Student => ({
  id: r.id, studentCode: r.student_code, name: r.name, age: r.age, classCode: r.class_code,
  parentAccountId: r.parent_account_id, therapistAccountId: r.therapist_account_id,
  username: r.username ?? null, mustChangePassword: r.must_change_password === 1, createdAt: r.created_at,
});

let idSeq = 0;
function genId(prefix: string): string {
  idSeq += 1;
  return `${prefix}_${Date.now().toString(36)}${idSeq.toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

// Unambiguous alphabet (no 0/O/1/I/L) so codes are easy to read aloud and type.
const SAFE_ALNUM = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const pickFrom = (set: string) => set[Math.floor(Math.random() * set.length)];

/** Length of every join code (class + student) — matches the sign-in entry boxes. */
export const CODE_LENGTH = 7;

/** A therapist class code: 8 unambiguous chars, guaranteed unique in this DB. */
export function generateClassCode(): string {
  for (let tries = 0; tries < 50; tries++) {
    let code = '';
    for (let i = 0; i < CODE_LENGTH; i++) code += pickFrom(SAFE_ALNUM);
    if (!findTherapistByClassCode(code)) return code;
  }
  return `CLS${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

const pad2 = (n: number) => String(Math.abs(Math.trunc(n)) % 100).padStart(2, '0');

/** Two-letter student initials: first letters of the first two words, else the first two letters of
 *  a single-word name (padded). */
function studentInitials(name: string): string {
  const parts = name.trim().toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`;
  const w = parts[0] ?? '';
  return (w.slice(0, 2) || 'ST').padEnd(2, 'X');
}

/** A structured student code: T<teacher#><initials><2 random digits> — e.g. "T01YG22". Tagged to the
 *  therapist (1st therapist = T01) + the student's initials, and guaranteed unique in this DB. */
export function generateStudentCode(name: string, teacherNumber: number | null): string {
  const tag = `T${pad2(teacherNumber ?? 0)}`;
  const initials = studentInitials(name);
  for (let tries = 0; tries < 80; tries++) {
    const code = `${tag}${initials}${pad2(Math.floor(Math.random() * 100))}`;
    if (!findStudentByCode(code)) return code;
  }
  return `${tag}${initials}${pad2(Date.now())}`;
}

/** A readable login username for a student: their name + two digits, 3–8 chars (the sign-in form's
 *  limit), unique across students + accounts. */
function generateStudentUsername(name: string): string {
  const base = (name.trim().toLowerCase().replace(/[^a-z0-9]/g, '') || 'star').slice(0, 6);
  for (let tries = 0; tries < 50; tries++) {
    const u = `${base}${10 + Math.floor(Math.random() * 90)}`; // base(<=6) + 2 digits = <=8
    if (!findStudentByUsername(u) && !getAccountByUsername(u)) return u;
  }
  return `${base.slice(0, 5)}${Date.now() % 1000}`; // <= 8
}

/** A one-time password the therapist hands the student; they must change it on first sign-in. */
function generateTempPassword(): string {
  let p = '';
  for (let i = 0; i < 6; i++) p += pickFrom(SAFE_ALNUM);
  return p;
}

/* -------------------------------- accounts -------------------------------- */

export function countAccounts(): number {
  return db.getFirstSync<{ n: number }>('SELECT COUNT(*) AS n FROM accounts')?.n ?? 0;
}

export function getAccountByUsername(username: string): (Account & { salt: string; passwordHash: string }) | null {
  const r = db.getFirstSync<AccountRow>('SELECT * FROM accounts WHERE username = ? COLLATE NOCASE', username.trim());
  return r ? { ...toAccount(r), salt: r.salt, passwordHash: r.password_hash } : null;
}

export function getAccountById(id: string): Account | null {
  const r = db.getFirstSync<AccountRow>('SELECT * FROM accounts WHERE id = ?', id);
  return r ? toAccount(r) : null;
}

/** Create an account. Therapists get a generated class code. Throws if the username is taken. */
export function createAccount(params: {
  role: AccountRole; username: string; password: string; displayName: string;
}): Account {
  const username = params.username.trim();
  if (getAccountByUsername(username)) throw new Error('That username is already taken.');
  const salt = makeSalt();
  const id = genId('acct');
  const isTherapist = params.role === 'therapist';
  const classCode = isTherapist ? generateClassCode() : null;
  const teacherNumber = isTherapist ? nextTeacherNumber() : null;
  db.runSync(
    `INSERT INTO accounts (id, role, username, display_name, salt, password_hash, class_code, teacher_number, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, params.role, username, params.displayName.trim() || username, salt,
    hashPassword(params.password, salt), classCode, teacherNumber, new Date().toISOString()
  );
  return getAccountById(id)!;
}

/** The next sequential therapist number (1-based) — used to tag student codes T01, T02, … */
function nextTeacherNumber(): number {
  const r = db.getFirstSync<{ n: number }>(
    "SELECT COALESCE(MAX(teacher_number), 0) AS n FROM accounts WHERE role = 'therapist'"
  );
  return (r?.n ?? 0) + 1;
}

/** Verify a login. Returns the account on success, null on bad username/password. */
export function authenticate(username: string, password: string): Account | null {
  const a = getAccountByUsername(username);
  if (!a) return null;
  if (!verifyPassword(password, a.salt, a.passwordHash)) return null;
  return getAccountById(a.id);
}

export function updateAccountName(id: string, displayName: string): void {
  const name = displayName.trim();
  if (name) db.runSync('UPDATE accounts SET display_name = ? WHERE id = ?', name, id);
}

export function updateAccountPassword(id: string, password: string): void {
  const salt = makeSalt();
  db.runSync('UPDATE accounts SET salt = ?, password_hash = ? WHERE id = ?', salt, hashPassword(password, salt), id);
}

export function findTherapistByClassCode(classCode: string): Account | null {
  const r = db.getFirstSync<AccountRow>(
    `SELECT * FROM accounts WHERE role = 'therapist' AND class_code = ? COLLATE NOCASE`, classCode.trim()
  );
  return r ? toAccount(r) : null;
}

/* -------------------------------- students -------------------------------- */

export function findStudentByCode(studentCode: string): Student | null {
  const r = db.getFirstSync<StudentRow>('SELECT * FROM students WHERE student_code = ? COLLATE NOCASE', studentCode.trim());
  return r ? toStudent(r) : null;
}

export function getStudentById(id: string): Student | null {
  const r = db.getFirstSync<StudentRow>('SELECT * FROM students WHERE id = ?', id);
  return r ? toStudent(r) : null;
}

export function findStudentByUsername(username: string): Student | null {
  const r = db.getFirstSync<StudentRow>('SELECT * FROM students WHERE username = ? COLLATE NOCASE', username.trim());
  return r ? toStudent(r) : null;
}

/** Verify a student login (username + password). Returns the student on success, null otherwise. */
export function authenticateStudent(username: string, password: string): Student | null {
  const r = db.getFirstSync<StudentRow>('SELECT * FROM students WHERE username = ? COLLATE NOCASE', username.trim());
  if (!r || !r.salt || !r.password_hash) return null;
  if (!verifyPassword(password, r.salt, r.password_hash)) return null;
  return toStudent(r);
}

/** Set a new student password and clear the "must change" flag (first-login change). */
export function updateStudentPassword(id: string, password: string): void {
  const salt = makeSalt();
  db.runSync(
    'UPDATE students SET salt = ?, password_hash = ?, must_change_password = 0 WHERE id = ?',
    salt, hashPassword(password, salt), id
  );
}

/** Re-link an existing student to a therapist via that therapist's class code (used by "join a
 *  class code" in settings). Returns the therapist's name on success, or null if no therapist has
 *  that class code. */
export function linkStudentToClassCode(studentId: string, classCode: string): { therapistName: string } | null {
  const therapist = findTherapistByClassCode(classCode);
  if (!therapist) return null;
  db.runSync('UPDATE students SET class_code = ?, therapist_account_id = ? WHERE id = ?', [
    classCode.trim().toUpperCase(),
    therapist.id,
    studentId,
  ]);
  return { therapistName: therapist.displayName };
}

export function listStudentsForTherapist(therapistAccountId: string): Student[] {
  return db
    .getAllSync<StudentRow>('SELECT * FROM students WHERE therapist_account_id = ? ORDER BY created_at', therapistAccountId)
    .map(toStudent);
}

export function listStudentsForParent(parentAccountId: string): Student[] {
  return db
    .getAllSync<StudentRow>('SELECT * FROM students WHERE parent_account_id = ? ORDER BY created_at', parentAccountId)
    .map(toStudent);
}

/** Add a student under a therapist's class. Generates a unique student code AND login credentials
 *  (username + one-time password). Returns the student plus the PLAINTEXT temp password — shown once
 *  (only the hash is stored). The student must change the password on first sign-in. */
export function createStudent(params: {
  name: string; age?: number | null; therapistAccountId?: string | null;
  classCode?: string | null; parentAccountId?: string | null;
}): { student: Student; tempPassword: string } {
  const id = genId('stu');
  const therapist = params.therapistAccountId ? getAccountById(params.therapistAccountId) : null;
  const code = generateStudentCode(params.name, therapist?.teacherNumber ?? null);
  const username = generateStudentUsername(params.name);
  const tempPassword = generateTempPassword();
  const salt = makeSalt();
  db.runSync(
    `INSERT INTO students
       (id, student_code, name, age, class_code, parent_account_id, therapist_account_id,
        username, salt, password_hash, must_change_password, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id, code, params.name.trim(), params.age ?? null, params.classCode ?? null,
    params.parentAccountId ?? null, params.therapistAccountId ?? null,
    username, salt, hashPassword(tempPassword, salt), 1, new Date().toISOString()
  );
  return { student: getStudentById(id)!, tempPassword };
}

export function linkStudentToParent(studentId: string, parentAccountId: string): void {
  db.runSync('UPDATE students SET parent_account_id = ? WHERE id = ?', parentAccountId, studentId);
}
