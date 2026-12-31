-- =========================================================================
-- Parent invite codes — a one-time, short-lived pairing code that links a
-- parent to a child WITHOUT ever sharing the child's permanent sign-in code.
--
-- Why: previously a parent linked by typing the child's permanent student_code
-- (their login credential). That code gets written down and passed around, so
-- anyone who saw it could both log in AS the kid and silently attach as parent.
-- Reusing a permanent login secret for linking was the weak point.
--
-- New flow:
--   1. The kid (signed in with their student code) OR the therapist (who owns
--      the student, so already holds the code) calls create_parent_invite ->
--      gets a 6-char code, valid ~20 min, single use. Any earlier UNUSED invite
--      for that student is invalidated first (only one live code at a time).
--   2. The parent (a real authenticated account) calls redeem_parent_invite ->
--      sets students.parent_id = auth.uid(), marks the invite used, and returns
--      the child's nickname + therapist name.
--
-- Security: the thing that gets shared (text/AirDrop/email) is ephemeral and
-- single-use, so a leak is self-healing; the permanent login code never leaves
-- the kid/therapist. 6 chars from a 31-symbol unambiguous alphabet ~= 887M
-- combos, with only one live code per student in a 20-min window -> brute force
-- is impractical. Redeeming requires an authenticated parent account.
--
-- Paste this whole file into the Supabase SQL Editor and Run.
-- =========================================================================

create table if not exists public.parent_invites (
  code         text primary key,
  student_id   uuid not null references public.students(id) on delete cascade,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null,
  used_at      timestamptz,
  used_by      uuid references public.profiles(id) on delete set null
);
create index if not exists parent_invites_student on public.parent_invites(student_id);

alter table public.parent_invites enable row level security;
-- RLS on with NO policies = deny all direct access for anon/authenticated.
-- Everything goes through the SECURITY DEFINER RPCs below.

-- 6-char code from an unambiguous alphabet (no O/0/I/1/L look-alikes).
create or replace function public._gen_invite_code()
returns text language plpgsql as $fn$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  result text := '';
  i int;
begin
  for i in 1..6 loop
    result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return result;
end;
$fn$;

-- Create a one-time parent invite for a student. Authorized by knowing the
-- student's code: the kid device holds its own code, and the therapist who owns
-- the student already holds it too. Invalidates any earlier unused invite.
-- Note: the OUT columns are named invite_code / invite_expires (NOT "code") so they can never
-- collide with the parent_invites.code column inside the body — avoids a 42702 ambiguity error.
create or replace function public.create_parent_invite(p_student_code text)
returns table (invite_code text, invite_expires timestamptz)
language plpgsql security definer set search_path = public as $fn$
declare
  v_student_id uuid;
  v_code text;
  v_exp timestamptz := now() + interval '20 minutes';
begin
  select id into v_student_id from public.students
  where upper(student_code) = upper(trim(p_student_code));
  if v_student_id is null then
    raise exception 'unknown student code';
  end if;

  -- Only one live invite per student.
  delete from public.parent_invites where student_id = v_student_id and used_at is null;

  loop
    v_code := public._gen_invite_code();
    exit when not exists (select 1 from public.parent_invites where code = v_code);
  end loop;

  insert into public.parent_invites (code, student_id, expires_at)
  values (v_code, v_student_id, v_exp);

  return query select v_code, v_exp;
end;
$fn$;

-- A parent redeems a one-time invite code to link to their child.
-- Must be an authenticated parent account. Validates existence, single-use and
-- expiry, then links and returns the child's nickname + therapist name.
create or replace function public.redeem_parent_invite(p_code text)
returns table (name text, therapist_name text)
language plpgsql security definer set search_path = public as $fn$
declare
  v_student_id uuid;
begin
  if auth.uid() is null then
    raise exception 'must be signed in';
  end if;

  select student_id into v_student_id
  from public.parent_invites
  where code = upper(trim(p_code))
    and used_at is null
    and expires_at > now();

  if v_student_id is null then
    raise exception 'invalid or expired code';
  end if;

  update public.parent_invites
  set used_at = now(), used_by = auth.uid()
  where code = upper(trim(p_code));

  update public.students
  set parent_id = auth.uid()
  where id = v_student_id;

  return query
    select s.name, pr.display_name
    from public.students s
    left join public.profiles pr on pr.id = s.therapist_id
    where s.id = v_student_id;
end;
$fn$;

grant execute on function public.create_parent_invite(text) to anon, authenticated;
grant execute on function public.redeem_parent_invite(text) to authenticated;
