-- Smoke test for 0001_init.sql. Plain Postgres: run 00_stub_for_plain_postgres.sql, the migration, then this file.
-- Every line printing "BUG" is a failure; "ok" lines are expected refusals.
-- In Supabase local, port these checks to pgTAP (supabase test db).
\set ON_ERROR_STOP 1
-- seed as owner
insert into auth.users values ('00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000a2'),('00000000-0000-0000-0000-0000000000b1'),('00000000-0000-0000-0000-0000000000b2');
insert into schools(id,name,parish) values ('10000000-0000-0000-0000-000000000001','Newell High','St. Elizabeth');
insert into careers values ('pilot','Pilot','#a78bff','{}');
insert into career_levels values ('pilot',1,'Cadet','x','{"head":"pcap"}',4,null),('pilot',2,'Student pilot','x','{"top":"pilot2"}',5,null),('pilot',3,'First officer','x','{"top":"pilot3"}',5,'{"topics":["Time","Speed"],"acc":70,"min":4}');
insert into packs(id,kind,title) values ('20000000-0000-0000-0000-000000000001','career','Pilot');
insert into questions(id,pack_id,career_id,career_level,topic,prompt,options,answer,status,source)
 select ('30000000-0000-0000-0000-0000000000'||lpad(g::text,2,'0'))::uuid,'20000000-0000-0000-0000-000000000001','pilot',case when g<=6 then 1 else 2 end,
   case when g%2=0 then 'Time' else 'Speed' end,'Question '||g,'["a","b","c","d"]',0,'approved','core' from generate_series(1,12) g;

set role authenticated;
-- teacher 1 signs up and creates class
set request.jwt.sub='00000000-0000-0000-0000-0000000000a1';
insert into teachers(id,school_id,display_name) values (auth.uid(),'10000000-0000-0000-0000-000000000001','Ms T');
insert into classes(id,school_id,name,grade,join_code,created_by) values ('40000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','4C',10,'ABC123',auth.uid());
insert into class_teachers values ('40000000-0000-0000-0000-000000000001',auth.uid());
insert into students(id,class_id,nickname) values ('50000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','KemFlash'),('50000000-0000-0000-0000-000000000002','40000000-0000-0000-0000-000000000001','Shani');
select set_student_pin('50000000-0000-0000-0000-000000000001','4-1-7');
select set_student_pin('50000000-0000-0000-0000-000000000002','0-0-0');

-- teacher 2, other school class, must not see 4C students
reset role; insert into schools(id,name) values ('10000000-0000-0000-0000-000000000002','Other'); set role authenticated;
set request.jwt.sub='00000000-0000-0000-0000-0000000000a2';
insert into teachers(id,school_id,display_name) values (auth.uid(),'10000000-0000-0000-0000-000000000002','Mr X');
select 'T2 sees students:', count(*) from students;

-- student 1 links
set request.jwt.sub='00000000-0000-0000-0000-0000000000b1';
select 'wrong pin ->', link_student('abc123','KemFlash','1-1-1');
select 'right pin ->', link_student('abc123','KemFlash','4-1-7');
select 'S1 sees students rows:', count(*) from students;
select 'S1 board:', nickname, rp from class_board order by nickname;
do $$ begin perform pin_hash from students; raise notice 'BUG pin readable'; exception when others then raise notice 'ok pin hidden: %', sqlerrm; end $$;
-- level 1 should be locked (0 skill points)
do $$ begin perform submit_match('{"client_id":"60000000-0000-0000-0000-000000000001","kind":"career","career_id":"pilot","career_level":1,"answers":[{"question_id":"30000000-0000-0000-0000-000000000001","picked":0,"ms":3000}]}'); raise notice 'BUG: locked level played'; exception when others then raise notice 'ok locked: %', sqlerrm; end $$;
-- ranked match with career questions to earn skill points
select submit_match('{"client_id":"60000000-0000-0000-0000-000000000002","kind":"ranked","timer_s":25,"answers":[{"question_id":"30000000-0000-0000-0000-000000000001","picked":0,"ms":5000},{"question_id":"30000000-0000-0000-0000-000000000002","picked":0,"ms":5000},{"question_id":"30000000-0000-0000-0000-000000000003","picked":0,"ms":500},{"question_id":"30000000-0000-0000-0000-000000000004","picked":2,"ms":5000}]}');
-- repeat same client_id
select submit_match('{"client_id":"60000000-0000-0000-0000-000000000002","kind":"ranked","answers":[{"question_id":"30000000-0000-0000-0000-000000000001","picked":0,"ms":5000}]}')->>'repeat' as repeat;
select skill_points, level from career_progress;
-- level 1 now: 6 questions all right
select submit_match(jsonb_build_object('client_id','60000000-0000-0000-0000-000000000003','kind','career','career_id','pilot','career_level',1,
  'answers',(select jsonb_agg(jsonb_build_object('question_id',id,'picked',0,'ms',4000)) from questions where career_level=1)));
select level, best from career_progress; select item_id from inventory order by 1;
-- level 3 should fail on level 2 not held
do $$ begin perform submit_match('{"client_id":"60000000-0000-0000-0000-000000000004","kind":"career","career_id":"pilot","career_level":3,"answers":[{"question_id":"30000000-0000-0000-0000-000000000007","picked":0,"ms":3000}]}'); raise notice 'BUG'; exception when others then raise notice 'ok: %', sqlerrm; end $$;
select rp, week_rp, xp, coins, matches, day_streak from student_stats;
-- direct write attempts must fail
do $$ begin update student_stats set rp=9999; if found then raise notice 'BUG: wrote rp'; else raise notice 'ok: no rows updated'; end if; end $$;
do $$ begin insert into matches(client_id,student_id,kind,played_at,score,correct,total,rp,xp,coins) values (gen_random_uuid(),app.current_student_id(),'ranked',now(),1,1,1,999,1,1); raise notice 'BUG'; exception when others then raise notice 'ok insert blocked: %', sqlerrm; end $$;
-- profile: wear unowned item
do $$ begin perform update_my_profile('{"top":"pilot"}',null,null); raise notice 'BUG'; exception when others then raise notice 'ok: %', sqlerrm; end $$;
select update_my_profile('{"head":"pcap"}','pilot','Cadet');
-- ideas
insert into ideas(class_id,student_id,category,body) values (app.current_student_class(),app.current_student_id(),'Cup','More buzzer rounds please');
-- student 2 links and should not see unapproved idea or S1's matches
set request.jwt.sub='00000000-0000-0000-0000-0000000000b2';
select link_student('ABC123','Shani','0-0-0') is not null as linked;
select 'S2 ideas:', count(*) from ideas; select 'S2 sees S1 matches:', count(*) from matches; select 'S2 topic_stats:', count(*) from topic_stats;
-- teacher view
set request.jwt.sub='00000000-0000-0000-0000-0000000000a1';
select 'T1 ideas:', count(*) from ideas; select 'T1 matches:', count(*) from matches;
update ideas set approved=true, status='try';
set request.jwt.sub='00000000-0000-0000-0000-0000000000b2';
select 'S2 ideas after approve:', count(*) from ideas;
-- lockout
set request.jwt.sub='00000000-0000-0000-0000-0000000000b2';
select link_student('ABC123','KemFlash','0-0-1') from generate_series(1,5);
do $$ begin perform link_student('ABC123','KemFlash','4-1-7'); raise notice 'BUG no lock'; exception when others then raise notice 'ok: %', sqlerrm; end $$;
-- cups recursion check
set request.jwt.sub='00000000-0000-0000-0000-0000000000a1';
insert into cups(id,name,scope,host_teacher) values ('70000000-0000-0000-0000-000000000001','House Cup','class',auth.uid());
insert into cup_entries(cup_id,class_id,approved_by) values ('70000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001',auth.uid());
select 'T1 cups', count(*) from cups;
set request.jwt.sub='00000000-0000-0000-0000-0000000000b1';
select 'S1 cups', count(*) from cups, cup_entries;
set request.jwt.sub='00000000-0000-0000-0000-0000000000a2';
select 'T2 cups', count(*) from cups;
reset role; select app.weekly_reset();
set role authenticated;
set request.jwt.sub='00000000-0000-0000-0000-0000000000a1';
insert into packs(id,kind,class_id,owner_id,title) values ('80000000-0000-0000-0000-000000000001','checkpoint','40000000-0000-0000-0000-000000000001',auth.uid(),'Form A');
insert into questions(id,pack_id,topic,prompt,options,answer,status,approved_by,approved_at) values
 ('81000000-0000-0000-0000-000000000001','80000000-0000-0000-0000-000000000001','Fractions','What is half of 10?','["5","2","10","20"]',0,'approved',auth.uid(),now()),
 ('81000000-0000-0000-0000-000000000002','80000000-0000-0000-0000-000000000001','Percent','50% of 8?','["2","4","6","8"]',1,'approved',auth.uid(),now());
insert into checkpoint_forms(id,title,form,pack_id,created_by) values ('82000000-0000-0000-0000-000000000001','Week 0','A','80000000-0000-0000-0000-000000000001',auth.uid());
insert into checkpoint_windows(id,class_id,form_id,week,opens_at,closes_at,opened_by) values ('83000000-0000-0000-0000-000000000001','40000000-0000-0000-0000-000000000001','82000000-0000-0000-0000-000000000001',0,now()-interval '1 hour',now()+interval '1 hour',auth.uid());
set request.jwt.sub='00000000-0000-0000-0000-0000000000b1';
select 'S1 can read checkpoint questions directly:', count(*) from questions where pack_id='80000000-0000-0000-0000-000000000001';
select * from start_checkpoint('83000000-0000-0000-0000-000000000001');
select submit_checkpoint('83000000-0000-0000-0000-000000000001','[{"question_id":"81000000-0000-0000-0000-000000000001","picked":0,"ms":4000},{"question_id":"81000000-0000-0000-0000-000000000002","picked":3,"ms":4000}]');
select 'S1 sees own attempt score', score from checkpoint_attempts;
do $$ begin perform submit_match('{"client_id":"60000000-0000-0000-0000-000000000009","kind":"ranked","answers":[{"question_id":"81000000-0000-0000-0000-000000000001","picked":0,"ms":3000}]}'); raise notice 'BUG checkpoint q in match'; exception when others then raise notice 'ok: %', sqlerrm; end $$;
set request.jwt.sub='00000000-0000-0000-0000-0000000000a1';
select 'T1 results', a.score, count(x.*) from checkpoint_attempts a join checkpoint_answers x on x.attempt_id=a.id group by a.score;
