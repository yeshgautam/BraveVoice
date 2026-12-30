-- Self-serve kid accounts ----------------------------------------------------
-- Kids who don't have a therapist can still get a portable login: a students row
-- with just a nickname + a unique code and NO therapist/class. The code is the
-- credential (same model as therapist-issued codes) — they type it on any device
-- to sign back in via the existing student_by_code RPC.
--
-- SECURITY DEFINER + anon grant so a code-only kid (no auth account) can create one.
-- Only a non-real-name NICKNAME is stored (the app never asks for a real name).

create or replace function public.create_self_student(p_name text)
returns table (id uuid, name text, student_code text, class_code text, therapist_name text)
language plpgsql security definer set search_path = public as $$
declare
  v_id   uuid;
  v_code text;
  v_name text := left(coalesce(nullif(trim(p_name), ''), 'Me'), 24);
begin
  for i in 1..20 loop
    -- "K" + 8 random uppercase alphanumerics (distinct from therapist "T" codes).
    v_code := 'K' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    begin
      insert into public.students (name, student_code, class_code, therapist_id, parent_id)
      values (v_name, v_code, null, null, null)
      returning students.id into v_id;
      return query select v_id, v_name, v_code, null::text, null::text;
      return;
    exception when unique_violation then
      -- code collided; loop and try another
    end;
  end loop;
  raise exception 'could not generate a unique student code';
end;
$$;

grant execute on function public.create_self_student(text) to anon, authenticated;
