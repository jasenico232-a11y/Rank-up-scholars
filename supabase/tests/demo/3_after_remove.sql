-- Part 3: nothing demo is left, and every real row is still there.
\set ON_ERROR_STOP 1
reset role;
select case when count(*) = 0 then 'ok no demo school' else 'BUG demo school left' end from public.schools where is_demo;
select case when count(*) = 0 then 'ok demo class gone' else 'BUG demo class left' end from public.classes where join_code = 'DEMO4C';
select case when count(*) = 0 then 'ok demo phone signed out and deleted' else 'BUG demo phone left' end
  from auth.users where id = '00000000-0000-0000-0000-0000000000d1';
select case when count(*) = 0 then 'ok no orphan stats' else 'BUG orphan stats' end
  from public.student_stats ss where not exists (select 1 from public.students s where s.id = ss.student_id);
select case when
    b.schools = (select count(*) from public.schools)
    and b.classes = (select count(*) from public.classes)
    and b.students = (select count(*) from public.students)
    and b.matches = (select count(*) from public.matches)
    and b.sessions = (select count(*) from public.student_sessions)
    and b.users = (select count(*) from auth.users)
    and b.teachers = (select count(*) from public.teachers)
  then 'ok every real row kept' else 'BUG real data changed' end
from real_before b;
