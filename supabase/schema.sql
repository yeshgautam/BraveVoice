-- ============================================================================
-- BraveVoice backend schema (Supabase / Postgres)
-- Run this once in the Supabase dashboard → SQL Editor → New query → Run.
-- It is idempotent-ish: safe to re-run (uses IF NOT EXISTS / OR REPLACE).
--
-- Model:
--   • Therapists & parents are Supabase Auth users, 1:1 with a `profiles` row.
--   • Students are NOT auth users — they sign in with just their code (T01YG22).
--     Student-side actions (validate code, record a session, read/complete
--     homework) go through SECURITY DEFINER functions keyed by the code, which
--     is the student's shared secret. Row-Level Security protects everything
--     therapists/parents read so each only sees their own people.
-- ============================================================================

-- ---------------------------------------------------------------- profiles ---
create table if not exists public.profiles (
  id            uuid primary key references auth.users on delete cascade,
  role          text not null check (role in ('parent', 'therapist')),
  username      text unique not null,
  display_name  text not null,
  class_code    text unique,          -- therapists only
  teacher_number int,                 -- therapists only (1st therapist = 1)
  created_at    timestamptz not null default now()
);
alter table public.profiles enable row level security;

drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles
  for select using (id = auth.uid());

drop policy if exists "profiles insert self" on public.profiles;
create policy "profiles insert self" on public.profiles
  for insert with check (id = auth.uid());

drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update using (id = auth.uid());

-- ---------------------------------------------------------------- students ---
create table if not exists public.students (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  student_code  text unique not null,
  class_code    text,
  therapist_id  uuid references public.profiles(id) on delete set null,
  parent_id     uuid references public.profiles(id) on delete set null,
  created_at    timestamptz not null default now()
);
alter table public.students enable row level security;

-- Therapists manage their own students; parents can read their linked child.
drop policy if exists "students therapist all" on public.students;
create policy "students therapist all" on public.students
  for all using (therapist_id = auth.uid()) with check (therapist_id = auth.uid());

drop policy if exists "students parent read" on public.students;
create policy "students parent read" on public.students
  for select using (parent_id = auth.uid());

-- ---------------------------------------------------------------- sessions ---
create table if not exists public.sessions (
  id            uuid primary key default gen_random_uuid(),
  student_code  text not null references public.students(student_code) on delete cascade,
  class_code    text,
  stars         int,
  duration_ms   int,
  metrics       jsonb,                -- fluency/stutter counts etc. (NO audio, NO transcript)
  created_at    timestamptz not null default now()
);
alter table public.sessions enable row level security;

-- Therapist/parent can read sessions for their students. (Students WRITE via RPC.)
drop policy if exists "sessions therapist read" on public.sessions;
create policy "sessions therapist read" on public.sessions
  for select using (
    exists (select 1 from public.students s
            where s.student_code = sessions.student_code and s.therapist_id = auth.uid())
  );

drop policy if exists "sessions parent read" on public.sessions;
create policy "sessions parent read" on public.sessions
  for select using (
    exists (select 1 from public.students s
            where s.student_code = sessions.student_code and s.parent_id = auth.uid())
  );

-- ---------------------------------------------------------------- homework ---
create table if not exists public.homework (
  id            uuid primary key default gen_random_uuid(),
  student_code  text not null,
  class_code    text,
  items         jsonb not null,
  assigned_at   timestamptz not null default now(),
  completed_at  timestamptz
);
alter table public.homework enable row level security;

drop policy if exists "homework therapist all" on public.homework;
create policy "homework therapist all" on public.homework
  for all using (
    exists (select 1 from public.students s
            where s.student_code = homework.student_code and s.therapist_id = auth.uid())
  ) with check (
    exists (select 1 from public.students s
            where s.student_code = homework.student_code and s.therapist_id = auth.uid())
  );

drop policy if exists "homework parent read" on public.homework;
create policy "homework parent read" on public.homework
  for select using (
    exists (select 1 from public.students s
            where s.student_code = homework.student_code and s.parent_id = auth.uid())
  );

-- =========================================================================
-- Student-side RPCs (code is the secret). SECURITY DEFINER = run as owner and
-- bypass RLS, but each function validates the code itself. Granted to anon so a
-- signed-out student iPad can call them.
-- =========================================================================

-- Validate a class code (for a child joining) OR a student code (for sign-in).
-- Returns the therapist's display name + class code, or nothing if unknown.
create or replace function public.find_class(p_code text)
returns table (class_code text, therapist_name text)
language sql security definer set search_path = public as $$
  select p.class_code, p.display_name
  from public.profiles p
  where p.role = 'therapist' and upper(p.class_code) = upper(trim(p_code))
  union all
  select s.class_code, pr.display_name
  from public.students s
  left join public.profiles pr on pr.id = s.therapist_id
  where upper(s.student_code) = upper(trim(p_code));
$$;

-- A student signs in with their code: returns their record if the code exists.
create or replace function public.student_by_code(p_code text)
returns table (id uuid, name text, student_code text, class_code text, therapist_name text)
language sql security definer set search_path = public as $$
  select s.id, s.name, s.student_code, s.class_code, pr.display_name
  from public.students s
  left join public.profiles pr on pr.id = s.therapist_id
  where upper(s.student_code) = upper(trim(p_code));
$$;

-- Record one practice session (student has no auth user — the code authorizes it).
create or replace function public.record_session(
  p_student_code text, p_class_code text, p_stars int, p_duration_ms int, p_metrics jsonb
) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.students where upper(student_code) = upper(trim(p_student_code))) then
    raise exception 'unknown student code';
  end if;
  insert into public.sessions (student_code, class_code, stars, duration_ms, metrics)
  values (trim(p_student_code), p_class_code, p_stars, p_duration_ms, p_metrics);
end;
$$;

-- Pending homework for a student code.
create or replace function public.homework_for(p_student_code text)
returns setof public.homework
language sql security definer set search_path = public as $$
  select * from public.homework
  where upper(student_code) = upper(trim(p_student_code)) and completed_at is null
  order by assigned_at;
$$;

-- A student finishes an assignment: mark every pending homework row that includes this game
-- (or 'Practice') as completed, so it drops off the kid's list and shows done to the therapist/parent.
create or replace function public.complete_homework(p_student_code text, p_game text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.homework h
  set completed_at = now()
  where upper(h.student_code) = upper(trim(p_student_code))
    and h.completed_at is null
    and exists (
      select 1 from jsonb_array_elements(h.items) it
      where it->>'game' = p_game
    );
end;
$$;

grant execute on function public.find_class(text)      to anon, authenticated;
grant execute on function public.student_by_code(text) to anon, authenticated;
grant execute on function public.record_session(text, text, int, int, jsonb) to anon, authenticated;
grant execute on function public.homework_for(text)    to anon, authenticated;
grant execute on function public.complete_homework(text, text) to anon, authenticated;
