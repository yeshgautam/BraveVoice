-- Care-team messaging for BraveVoice.
-- Run this once in the Supabase dashboard → SQL Editor (same as schema.sql).
--
-- One thread per student, shared by that student's therapist, parent, and the child. Grown-ups
-- (therapist/parent) are Supabase Auth users and read/write the table directly under RLS, scoped to
-- students they're linked to via public.students (therapist_id / parent_id). The child has no auth
-- session — it reads/writes by its student_code through anon SECURITY DEFINER RPCs, exactly like
-- homework_for / record_session. sender_name is denormalized onto each row so readers never need to
-- join profiles (whose RLS only exposes your own row).

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  student_code text not null,
  sender_role text not null check (sender_role in ('parent', 'therapist', 'child')),
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null default 'Member',
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index if not exists messages_student_code_created_idx
  on public.messages (student_code, created_at);

alter table public.messages enable row level security;

-- A therapist or parent linked to the student can read the whole thread.
drop policy if exists "messages grownup read" on public.messages;
create policy "messages grownup read" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.students s
      where s.student_code = messages.student_code
        and (s.therapist_id = auth.uid() or s.parent_id = auth.uid())
    )
  );

-- A linked therapist or parent can post, but only AS THEMSELVES (sender_id = them, and the role
-- must match their profile role).
drop policy if exists "messages grownup insert" on public.messages;
create policy "messages grownup insert" on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and sender_role = (select role from public.profiles where id = auth.uid())
    and exists (
      select 1 from public.students s
      where s.student_code = messages.student_code
        and (s.therapist_id = auth.uid() or s.parent_id = auth.uid())
    )
  );

-- Child (anon, code-only) reads their thread. The student_code acts as the shared secret, the same
-- posture as the existing homework_for / student_by_code RPCs.
create or replace function public.messages_for(p_student_code text)
returns table (id uuid, sender_role text, sender_name text, body text, created_at timestamptz)
language sql security definer set search_path = public as $$
  select m.id, m.sender_role, m.sender_name, m.body, m.created_at
  from public.messages m
  where m.student_code = p_student_code
  order by m.created_at asc;
$$;

-- Child posts to their thread.
create or replace function public.send_message(p_student_code text, p_body text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  new_id uuid;
begin
  if p_body is null or char_length(p_body) = 0 or char_length(p_body) > 2000 then
    raise exception 'invalid body';
  end if;
  if not exists (select 1 from public.students where student_code = p_student_code) then
    raise exception 'unknown student';
  end if;
  insert into public.messages (student_code, sender_role, sender_id, sender_name, body)
  values (p_student_code, 'child', null, 'Student', p_body)
  returning id into new_id;
  return new_id;
end;
$$;

grant execute on function public.messages_for(text) to anon, authenticated;
grant execute on function public.send_message(text, text) to anon, authenticated;

notify pgrst, 'reload schema';
