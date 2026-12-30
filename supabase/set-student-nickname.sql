-- A code-only kid can set/update their own nickname (what a therapist/parent see — never a real
-- name). SECURITY DEFINER so it works without an authenticated user. Apply in the Supabase SQL Editor.
create or replace function public.set_student_nickname(p_code text, p_name text)
returns void
language plpgsql
security definer
set search_path = public
as $fn$
begin
  update public.students
     set name = left(trim(p_name), 24)
   where upper(student_code) = upper(trim(p_code));
end;
$fn$;

grant execute on function public.set_student_nickname(text, text) to anon, authenticated;
