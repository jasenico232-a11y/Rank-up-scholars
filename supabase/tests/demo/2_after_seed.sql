-- Part 2: the demo class is in. A phone joins it and plays, like on a demo day.
\set ON_ERROR_STOP 1
reset role;
select 'demo students:', count(*) from public.students s join public.classes c on c.id = s.class_id
  join public.schools sc on sc.id = c.school_id where sc.is_demo;
insert into auth.users (id, is_anonymous) values ('00000000-0000-0000-0000-0000000000d1', true);
set role authenticated;
set request.jwt.sub = '00000000-0000-0000-0000-0000000000d1';
select 'demo phone linked:', link_student('demo4c', 'KemFlash', '4-1-7') is not null;
reset role;
insert into public.matches (client_id, student_id, kind, played_at, score, correct, total, rp, xp, coins)
  select gen_random_uuid(), ss.student_id, 'ranked', now(), 300, 3, 4, 15, 30, 35
  from public.student_sessions ss where ss.auth_user_id = '00000000-0000-0000-0000-0000000000d1';
select 'demo match saved:', count(*) from public.matches m join public.student_sessions ss on ss.student_id = m.student_id
  where ss.auth_user_id = '00000000-0000-0000-0000-0000000000d1';
