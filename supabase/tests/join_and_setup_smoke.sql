-- Smoke test for 0002_join_and_setup.sql. Run after rls_and_scoring_smoke.sql
-- on the same database. Every "BUG" line is a failure.
\set ON_ERROR_STOP 1
reset role;
insert into auth.users values ('00000000-0000-0000-0000-0000000000a3'),('00000000-0000-0000-0000-0000000000b3') on conflict do nothing;
set role authenticated;

-- A new teacher sees the school list before having a school.
set request.jwt.sub='00000000-0000-0000-0000-0000000000a3';
select 'new teacher schools:', count(*) from school_choices();
do $$ begin perform create_class('7B', 7::smallint); raise notice 'BUG class without school'; exception when others then raise notice 'ok: %', sqlerrm; end $$;
insert into teachers(id,school_id,display_name) values (auth.uid(),'10000000-0000-0000-0000-000000000001','Miss G');
select 'class made:', create_class('7B', 7::smallint) is not null;
select 'code looks right:', join_code ~ '^[A-HJKMNP-Z2-9]{6}$' from classes where name = '7B';
select 'teacher linked:', count(*) from class_teachers ct join classes c on c.id = ct.class_id where c.name = '7B';
insert into students(class_id,nickname) select id, 'Dre' from classes where name = '7B';
insert into students(class_id,nickname) select id, 'Tia' from classes where name = '7B';
do $$ begin insert into students(class_id,nickname,avatar) select id, 'Bad', '{"top":"x\"><script>"}' from classes where name = '7B'; raise notice 'BUG bad avatar stored'; exception when others then raise notice 'ok avatar refused'; end $$;
select 'pins made:', count(*) filter (where pin ~ '^[0-8]-[0-8]-[0-8]$') from new_student_pins((select id from classes where name = '7B'));
insert into students(class_id,nickname) select id, 'Kai' from classes where name = '7B';
select 'cards Dre=t,Kai=f,Tia=t:', string_agg(nickname || '=' || has_card, ',' order by nickname) from class_students((select id from classes where name = '7B'));

-- Another teacher cannot make PINs for that class.
set request.jwt.sub='00000000-0000-0000-0000-0000000000a2';
do $$ begin perform new_student_pins((select id from classes where name = '7B')); raise notice 'BUG other teacher made pins'; exception when others then raise notice 'ok: %', sqlerrm; end $$;
select 'teacher cannot list roster:', count(*) from class_roster((select join_code from classes where name = '4C'));

-- A fresh device sees the nicknames for a real code and nothing for a wrong one.
reset role;
create temp table codes as select id, name, join_code from classes;
grant select on codes to authenticated;
set role authenticated;
set request.jwt.sub='00000000-0000-0000-0000-0000000000b3';
select 'roster 7B:', string_agg(nickname, ',') from class_roster((select lower(join_code) from codes where name = '7B'));
select 'roster wrong code:', count(*) from class_roster('ZZZZZZ');
set request.jwt.sub='00000000-0000-0000-0000-0000000000a2';
select 'other teacher sees 0 students:', count(*) from class_students((select id from codes where name = '7B'));
set request.jwt.sub='00000000-0000-0000-0000-0000000000b3';

-- A linked student cannot read the school list or save a junk look.
set request.jwt.sub='00000000-0000-0000-0000-0000000000b1';
select 'student schools:', count(*) from school_choices();
do $$ begin perform update_my_profile('{"hair":"<b>"}', null, null); raise notice 'BUG junk look saved'; exception when others then raise notice 'ok: %', sqlerrm; end $$;
select update_my_profile('{"hair":"locs","skin":"#E5B791","top":"teal"}', null, null);
select 'good look saved:', avatar->>'hair' = 'locs' from students where id = '50000000-0000-0000-0000-000000000001';
