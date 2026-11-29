-- ============================================================================
-- Account deletion (App Store requirement: any app with sign-up must let users
-- delete their account in-app). Run once in Supabase → SQL Editor → Run.
--
-- A SECURITY DEFINER function runs as its owner (postgres), so it can delete the
-- caller's auth.users row (which cascades to their profile). It only ever
-- touches auth.uid() — the signed-in caller — so one user can never delete
-- another's account.
--   • Therapist: their students + those students' sessions/homework are removed.
--   • Parent: their child rows are simply unlinked (the child belongs to the
--     therapist, not the parent).
-- ============================================================================

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in';
  end if;

  -- Therapist: delete their students' homework + sessions, then the students.
  -- (sessions have an ON DELETE CASCADE from students; homework does not.)
  delete from public.homework
    where student_code in (select student_code from public.students where therapist_id = me);
  delete from public.students where therapist_id = me;

  -- Parent: unlink from any child (don't delete the child — it's the therapist's).
  update public.students set parent_id = null where parent_id = me;

  -- Finally remove the auth user; the profiles row cascades (FK on delete cascade).
  delete from auth.users where id = me;
end;
$$;

grant execute on function public.delete_my_account() to authenticated;

-- Tell PostgREST to reload so the RPC is callable immediately.
notify pgrst, 'reload schema';
