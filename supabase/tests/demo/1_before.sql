-- Demo removal test, part 1: runs after the other smoke tests, which leave
-- a real school (Newell High) with classes, students, matches and linked
-- phones. Record what is real, so part 3 can prove removal left it alone.
\set ON_ERROR_STOP 1
reset role;
update auth.users set email = 'teacher.one@example.test' where id = '00000000-0000-0000-0000-0000000000a1';
-- The real students' phones are anonymous sign-ins, like the demo phones.
update auth.users set is_anonymous = true where id in (select auth_user_id from public.student_sessions);
create table real_before as select
  (select count(*) from public.schools) as schools,
  (select count(*) from public.classes) as classes,
  (select count(*) from public.students) as students,
  (select count(*) from public.matches) as matches,
  (select count(*) from public.student_sessions) as sessions,
  (select count(*) from auth.users) as users,
  (select count(*) from public.teachers) as teachers;
