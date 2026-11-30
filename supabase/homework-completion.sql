-- Run this once in the Supabase SQL editor (Dashboard → SQL → New query → Run).
-- Lets a signed-out student iPad mark an assignment finished, so the homework drops off
-- the kid's list and shows as completed on the therapist/parent dashboard.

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

grant execute on function public.complete_homework(text, text) to anon, authenticated;
