// Cloud account layer (Supabase) — the real cross-device ecosystem. Therapists & parents are
// Supabase Auth users; students are rows identified by their code. Row-Level Security on the
// backend scopes every read. This replaces the local-only SQLite accounts for networked features.

import { emailForUsername, supabase } from '@/lib/supabase';

export type CloudRole = 'parent' | 'therapist';
export type CloudProfile = {
  id: string;
  role: CloudRole;
  username: string;
  displayName: string;
  classCode: string | null;
  teacherNumber: number | null;
};
export type CloudStudent = {
  id: string;
  name: string;
  studentCode: string;
  classCode: string | null;
  therapistId: string | null;
  parentId: string | null;
};

type Row = Record<string, unknown>;
const str = (v: unknown): string => (typeof v === 'string' ? v : '');
const numOrNull = (v: unknown): number | null => (typeof v === 'number' ? v : null);
const strOrNull = (v: unknown): string | null => (typeof v === 'string' ? v : null);

const SAFE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no O/0/I/1 mix-ups
const pad2 = (n: number) => String(Math.abs(Math.trunc(n)) % 100).padStart(2, '0');
function initials(name: string): string {
  const p = name.trim().toUpperCase().replace(/[^A-Z ]/g, ' ').split(/\s+/).filter(Boolean);
  if (p.length >= 2) return `${p[0][0]}${p[1][0]}`;
  const w = p[0] ?? '';
  return (w.slice(0, 2) || 'ST').padEnd(2, 'X');
}
const randSafe = (n: number) =>
  Array.from({ length: n }, () => SAFE[Math.floor(Math.random() * SAFE.length)]).join('');
/** Structured 9-char student code: T<teacher#><initials><4 random>, e.g. T01YGK29R. */
function makeStudentCode(name: string, teacherNumber: number | null): string {
  return `T${pad2(teacherNumber ?? 0)}${initials(name)}${randSafe(4)}`;
}

const toProfile = (r: Row): CloudProfile => ({
  id: str(r.id),
  role: str(r.role) as CloudRole,
  username: str(r.username),
  displayName: str(r.display_name),
  classCode: strOrNull(r.class_code),
  teacherNumber: numOrNull(r.teacher_number),
});
const toStudent = (r: Row): CloudStudent => ({
  id: str(r.id),
  name: str(r.name),
  studentCode: str(r.student_code),
  classCode: strOrNull(r.class_code),
  therapistId: strOrNull(r.therapist_id),
  parentId: strOrNull(r.parent_id),
});

/* -------------------------------- auth -------------------------------- */

/** Create a therapist/parent account and its profile (class code + teacher number assigned
 *  server-side for therapists). Signs the new user in. */
export async function cloudSignUp(
  role: CloudRole,
  username: string,
  password: string,
  displayName: string
): Promise<CloudProfile> {
  // Clear any stale/leftover session first so signUp isn't done "on top of" another account's
  // token (which can leave the new account in a half-signed-in state). Local-only, no network.
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  const { error: signErr } = await supabase.auth.signUp({ email: emailForUsername(username), password });
  if (signErr) {
    throw new Error(/registered|already/i.test(signErr.message) ? 'That username is already taken.' : signErr.message);
  }
  const { data, error } = await supabase.rpc('setup_profile', {
    p_role: role,
    p_username: username,
    p_display_name: displayName,
  });
  if (error) throw new Error(error.message);
  return toProfile(data as Row);
}

/** Sign in a therapist/parent by username + password. Returns the profile, or null if wrong. */
export async function cloudSignIn(username: string, password: string): Promise<CloudProfile | null> {
  // Drop any stale local session before the password grant. A leftover/expired refresh token in
  // storage can otherwise make signInWithPassword fail even with the right credentials. Local-only.
  await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
  const { error } = await supabase.auth.signInWithPassword({ email: emailForUsername(username), password });
  if (error) {
    if (__DEV__) console.warn('cloudSignIn failed:', error.message);
    return null;
  }
  return getMyProfile();
}

export async function getMyProfile(): Promise<CloudProfile | null> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return null;
  const { data, error } = await supabase.from('profiles').select('*').eq('id', u.user.id).maybeSingle();
  if (error || !data) return null;
  return toProfile(data as Row);
}

export async function cloudSignOut(): Promise<void> {
  await supabase.auth.signOut();
}

export async function updateMyPassword(password: string): Promise<void> {
  await supabase.auth.updateUser({ password });
}

export async function updateMyDisplayName(name: string): Promise<void> {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return;
  await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', u.user.id);
}

/** Permanently delete the signed-in therapist/parent account (App Store requirement).
 *  A SECURITY DEFINER RPC removes the auth user + their data server-side; then we sign out. */
export async function cloudDeleteMyAccount(): Promise<boolean> {
  const { error } = await supabase.rpc('delete_my_account');
  if (error) return false;
  await supabase.auth.signOut();
  return true;
}

/* ------------------------------ students ------------------------------ */

/** Therapist adds a student (server-stored, RLS-scoped to them). Returns the new student with its
 *  structured code. Retries on the rare code collision. */
export async function createStudentCloud(name: string): Promise<CloudStudent> {
  const me = await getMyProfile();
  if (!me || me.role !== 'therapist') throw new Error('Only a therapist can add students.');
  for (let tries = 0; tries < 12; tries++) {
    const code = makeStudentCode(name, me.teacherNumber);
    // The child's name is NEVER stored in the cloud — only the code. The typed name is used here
    // just to derive the code's initials, and kept in the therapist's device-only roster.
    const { data, error } = await supabase
      .from('students')
      .insert({ name: '', student_code: code, class_code: me.classCode, therapist_id: me.id })
      .select()
      .single();
    if (!error && data) return toStudent(data as Row);
    if (error && !/duplicate|unique/i.test(error.message)) throw new Error(error.message);
  }
  throw new Error('Could not generate a unique code — please try again.');
}

/** A kid with no therapist creates their own portable account: a code they can sign in with on any
 *  device. Only a nickname is stored (never a real name). Returns the new student, or null offline. */
export async function createSelfStudentCloud(
  nickname: string
): Promise<{ id: string; name: string; studentCode: string; classCode: null } | null> {
  const { data, error } = await supabase.rpc('create_self_student', { p_name: nickname });
  const rows = (data as Row[]) ?? [];
  if (error || !rows.length) {
    if (__DEV__) console.warn('create_self_student failed:', error?.message);
    return null;
  }
  const r = rows[0];
  return { id: str(r.id), name: str(r.name), studentCode: str(r.student_code), classCode: null };
}

/** A kid sets/updates their own nickname by code. This is what a therapist or parent sees on their
 *  caseload — never a real name. SECURITY DEFINER RPC, so a code-only kid can update their own row. */
export async function setStudentNicknameCloud(code: string | null, nickname: string): Promise<void> {
  const c = (code ?? '').trim();
  const n = nickname.trim();
  if (!c || !n) return;
  const { error } = await supabase.rpc('set_student_nickname', { p_code: c, p_name: n });
  if (error && __DEV__) console.warn('set_student_nickname failed:', error.message);
}

/** The signed-in therapist's (or parent's) students, via RLS. */
export async function listMyStudents(): Promise<CloudStudent[]> {
  const { data, error } = await supabase.from('students').select('*').order('created_at');
  if (error || !data) return [];
  return (data as Row[]).map(toStudent);
}

/** Kid or therapist mints a one-time parent-invite code (expires ~20 min, single use).
 *  The permanent sign-in code is never shared — only this ephemeral code is. */
export async function createParentInviteCloud(
  studentCode: string
): Promise<{ code: string; expiresAt: string } | null> {
  const { data, error } = await supabase.rpc('create_parent_invite', { p_student_code: studentCode });
  const rows = (data as Row[]) ?? [];
  if (error || !rows.length) {
    if (__DEV__ && error) console.warn('[cloud] create_parent_invite', error.message);
    return null;
  }
  return { code: str(rows[0].invite_code), expiresAt: str(rows[0].invite_expires) };
}

/** A parent redeems a one-time invite code to link to their child. Returns child + therapist name. */
export async function redeemParentInviteCloud(
  code: string
): Promise<{ name: string; therapistName: string | null } | null> {
  const { data, error } = await supabase.rpc('redeem_parent_invite', { p_code: code });
  const rows = (data as Row[]) ?? [];
  if (error || !rows.length) {
    if (__DEV__ && error) console.warn('[cloud] redeem_parent_invite', error.message);
    return null;
  }
  return { name: str(rows[0].name), therapistName: strOrNull(rows[0].therapist_name) };
}

/* ------------------------- codes (student side) ----------------------- */

/** Validate a class code OR student code (used when joining/signing in). Cross-device. */
export async function findClassCloud(code: string): Promise<{ classCode: string | null; therapistName: string | null } | null> {
  const { data, error } = await supabase.rpc('find_class', { p_code: code });
  const rows = (data as Row[]) ?? [];
  if (error || !rows.length) return null;
  return { classCode: strOrNull(rows[0].class_code), therapistName: strOrNull(rows[0].therapist_name) };
}

/** Look up a student by their code (sign in with just a code). */
export async function studentByCodeCloud(code: string): Promise<{
  id: string; name: string; studentCode: string; classCode: string | null; therapistName: string | null;
} | null> {
  const { data, error } = await supabase.rpc('student_by_code', { p_code: code });
  const rows = (data as Row[]) ?? [];
  if (error || !rows.length) return null;
  const r = rows[0];
  return {
    id: str(r.id),
    name: str(r.name),
    studentCode: str(r.student_code),
    classCode: strOrNull(r.class_code),
    therapistName: strOrNull(r.therapist_name),
  };
}

/* ---------------------------- sessions/sync --------------------------- */

/** Upload one practice session (student authorizes via their code). */
export async function recordSessionCloud(
  studentCode: string,
  classCode: string | null,
  stars: number,
  durationMs: number,
  metrics: unknown
): Promise<boolean> {
  const { error } = await supabase.rpc('record_session', {
    p_student_code: studentCode,
    p_class_code: classCode,
    p_stars: stars,
    p_duration_ms: durationMs,
    p_metrics: metrics ?? {},
  });
  return !error;
}

/** Mark a student's assigned homework for this game as completed in the cloud (code authorizes it),
 *  so it drops from the kid's list and shows as done to the therapist/parent. */
export async function completeHomeworkCloud(studentCode: string, game: string): Promise<boolean> {
  const { error } = await supabase.rpc('complete_homework', { p_student_code: studentCode, p_game: game });
  return !error;
}

/** A student's sessions for the therapist/parent dashboard (RLS-scoped). Newest first. */
export async function sessionsForStudentCloud(studentCode: string): Promise<Row[]> {
  const { data, error } = await supabase
    .from('sessions')
    .select('*')
    .eq('student_code', studentCode)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data as Row[];
}

export type CloudSession = {
  id: string;
  gameName: string;
  strategyName: string;
  fluencyScore: number;
  starsEarned: number;
  wordsCorrect: number;
  wordsAttempted: number;
  sessionDate: string;
  stutter: { total: number; blocks: number; repetitions: number; prolongations: number };
};
const num = (v: unknown): number => (typeof v === 'number' ? v : 0);

/** Look up one of the therapist's students by id (RLS-scoped). */
export async function getStudentByIdCloud(id: string): Promise<CloudStudent | null> {
  const { data, error } = await supabase.from('students').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;
  return toStudent(data as Row);
}

/* ------------------------------ homework ------------------------------ */

export type HomeworkItem = {
  technique: string;
  difficulty: string;
  repetitions: number;
  game: string; // a game name, or 'Practice'
  grading?: 'fin' | 'self' | 'choice'; // fin = app grades, self = child grades, choice = child picks
  words?: string[]; // specific words/phrases to practice (from a sound bank or custom); empty = default
};
export type CloudHomework = {
  id: string;
  items: HomeworkItem[];
  assignedAt: string;
  completedAt: string | null;
};
const toHomework = (r: Row): CloudHomework => ({
  id: str(r.id),
  items: Array.isArray(r.items) ? (r.items as HomeworkItem[]) : [],
  assignedAt: str(r.assigned_at),
  completedAt: strOrNull(r.completed_at),
});

/** Therapist assigns homework to a student (persists to the cloud; RLS-scoped to them). */
export async function assignHomeworkCloud(
  studentCode: string,
  classCode: string | null,
  items: HomeworkItem[]
): Promise<boolean> {
  const { error } = await supabase
    .from('homework')
    .insert({ student_code: studentCode, class_code: classCode, items });
  return !error;
}

/** Pending homework for a SIGNED-OUT student (code-only). Uses the anon-granted RPC, since the kid
 *  has no Supabase auth session and can't read the homework table through RLS. */
export async function studentHomeworkRpc(studentCode: string): Promise<CloudHomework[]> {
  const { data, error } = await supabase.rpc('homework_for', { p_student_code: studentCode });
  if (error || !data) return [];
  return (data as Row[]).map(toHomework);
}

/** All homework assigned to a student (newest first), for the therapist/parent dashboards. */
export async function homeworkForStudentCloud(studentCode: string): Promise<CloudHomework[]> {
  const { data, error } = await supabase
    .from('homework')
    .select('*')
    .eq('student_code', studentCode)
    .order('assigned_at', { ascending: false });
  if (error || !data) return [];
  return (data as Row[]).map(toHomework);
}

/** A student's sessions mapped to the detail-screen shape (unpacks the metrics jsonb). */
export async function studentSessionsCloud(studentCode: string): Promise<CloudSession[]> {
  const rows = await sessionsForStudentCloud(studentCode);
  return rows.map((r) => {
    const m = (r.metrics ?? {}) as Record<string, unknown>;
    const st = (m.stutter ?? {}) as Record<string, unknown>;
    return {
      id: str(r.id),
      gameName: str(m.gameName) || 'Practice',
      strategyName: str(m.strategyName) || 'Any',
      fluencyScore: num(m.fluencyScore),
      starsEarned: num(r.stars),
      wordsCorrect: num(m.wordsCorrect),
      wordsAttempted: num(m.wordsAttempted),
      sessionDate: str(r.created_at),
      stutter: {
        total: num(st.total),
        blocks: num(st.blocks),
        repetitions: num(st.repetitions),
        prolongations: num(st.prolongations),
      },
    };
  });
}

/* ------------------------------------------------------------------ */
/* Care-team messaging — one thread per student, shared by that       */
/* student's therapist, parent, and the child. Grown-ups read/write   */
/* the `messages` table directly (RLS scopes them to their linked      */
/* students); the code-only child goes through anon SECURITY DEFINER   */
/* RPCs (messages_for / send_message), exactly like homework/sessions.  */
/* Requires supabase/messages.sql to be applied in the dashboard.       */
/* ------------------------------------------------------------------ */

export type ChatSenderRole = 'parent' | 'therapist' | 'child';
export type ChatMessage = {
  id: string;
  senderRole: ChatSenderRole;
  senderName: string;
  body: string;
  createdAt: string;
};

function toChatMessage(r: Record<string, unknown>): ChatMessage {
  return {
    id: str(r.id),
    senderRole: (str(r.sender_role) || 'parent') as ChatSenderRole,
    senderName: str(r.sender_name) || 'Member',
    body: str(r.body),
    createdAt: str(r.created_at),
  };
}

/** Grown-up (therapist/parent) read of a student's care-team thread. RLS enforces that the caller
 *  is that student's therapist or parent. Returns [] if the table isn't there yet. */
export async function messagesForStudentCloud(studentCode: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id, sender_role, sender_name, body, created_at')
    .eq('student_code', studentCode)
    .order('created_at', { ascending: true });
  if (error || !data) return [];
  return (data as Record<string, unknown>[]).map(toChatMessage);
}

/** Grown-up post to a student's thread, as themselves (role + display name from their profile). */
export async function sendMessageCloud(studentCode: string, body: string): Promise<boolean> {
  const profile = await getMyProfile();
  if (!profile) return false;
  const { error } = await supabase.from('messages').insert({
    student_code: studentCode,
    sender_role: profile.role,
    sender_id: profile.id,
    sender_name: profile.displayName,
    body,
  });
  return !error;
}

/** Child (code-only, no auth) read of their thread via anon RPC. */
export async function messagesForStudentRpc(studentCode: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase.rpc('messages_for', { p_student_code: studentCode });
  if (error || !data) return [];
  return (data as Record<string, unknown>[]).map(toChatMessage);
}

/** Child post to their thread via anon RPC (stored as sender_role='child', name 'Student'). */
export async function sendMessageChildRpc(studentCode: string, body: string): Promise<boolean> {
  const { error } = await supabase.rpc('send_message', { p_student_code: studentCode, p_body: body });
  return !error;
}
