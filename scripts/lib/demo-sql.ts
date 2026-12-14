/**
 * SQL for the demo (filler) data, shared by scripts/seed-demo.ts and the
 * database test. Everything demo hangs off a school with is_demo = true,
 * so removal never needs to guess what is filler.
 */
import { stableId } from "./db";
import { jsonb, lit } from "./sql";

export type DemoStudent = { nickname: string; pin: string; rp: number; week_rp: number; xp: number; coins: number; dream_job?: string; avatar: Record<string, string> };
export type Demo = { school: string; class: { name: string; grade: number; join_code: string }; students: DemoStudent[] };

export const DEMO_SCHOOL_ID = stableId("school:demo");
export const DEMO_CLASS_ID = stableId("class:demo");
const SCHOOL_ID = DEMO_SCHOOL_ID;
const CLASS_ID = DEMO_CLASS_ID;

export function seedSql(demo: Demo, teacherEmail: string): string {
  const owned = (a: Record<string, string>) =>
    ["top", "head", "extra", "shoe"].filter((k) => a[k] && a[k] !== "none").map((k) => `${k}:${a[k]}`);
  const rows = demo.students.map((s) => {
    const id = stableId(`student:demo:${s.nickname}`);
    const items = ["top:coral", "top:teal", "head:none", "extra:none", "shoe:white", ...owned(s.avatar)];
    return `
insert into public.students (id, class_id, nickname, avatar, dream_job, consent_status, pin_hash)
  values (${lit(id)}, ${lit(CLASS_ID)}, ${lit(s.nickname)}, ${jsonb(s.avatar)}, ${lit(s.dream_job ?? null)}, 'given',
    extensions.crypt(${lit(s.pin)}, extensions.gen_salt('bf', 8)))
  on conflict (id) do update set nickname = excluded.nickname, avatar = excluded.avatar, dream_job = excluded.dream_job, pin_hash = excluded.pin_hash, pin_failed = 0, locked_until = null;
insert into public.student_stats (student_id, rp, week_rp, xp, coins) values (${lit(id)}, ${s.rp}, ${s.week_rp}, ${s.xp}, ${s.coins})
  on conflict (student_id) do update set rp = excluded.rp, week_rp = excluded.week_rp, xp = excluded.xp, coins = excluded.coins;
insert into public.inventory (student_id, item_id, source) select ${lit(id)}, x, 'starter' from unnest(array[${items.map(lit).join(",")}]) x on conflict do nothing;`;
  });
  return `
do $$ begin
  if not exists (select 1 from public.teachers t join auth.users u on u.id = t.id where lower(u.email) = lower(${lit(teacherEmail)})) then
    raise exception 'No teacher with that email. Sign up on the site first, then run this again.';
  end if;
end $$;
insert into public.schools (id, name, parish, is_demo) values (${lit(SCHOOL_ID)}, ${lit(demo.school)}, 'Demo', true)
  on conflict (id) do update set name = excluded.name, is_demo = true;
update public.teachers set school_id = ${lit(SCHOOL_ID)}
  where school_id is null and id = (select id from auth.users where lower(email) = lower(${lit(teacherEmail)}));
insert into public.classes (id, school_id, name, grade, join_code, created_by)
  select ${lit(CLASS_ID)}, ${lit(SCHOOL_ID)}, ${lit(demo.class.name)}, ${demo.class.grade}, ${lit(demo.class.join_code)}, u.id
  from auth.users u where lower(u.email) = lower(${lit(teacherEmail)})
  on conflict (id) do update set name = excluded.name, grade = excluded.grade, join_code = excluded.join_code;
insert into public.class_teachers (class_id, teacher_id)
  select ${lit(CLASS_ID)}, u.id from auth.users u where lower(u.email) = lower(${lit(teacherEmail)}) on conflict do nothing;
${rows.join("\n")}`;
}

// The demo rows, gathered once so every step below works on the same set.
// Devices are the anonymous sign-ins of phones that joined a demo class.
const GATHER = `
create temp table demo_schools on commit drop as select id from public.schools where is_demo;
create temp table demo_classes on commit drop as select id from public.classes where school_id in (select id from demo_schools);
create temp table demo_students on commit drop as select id, nickname from public.students where class_id in (select id from demo_classes);
create temp table demo_devices on commit drop as
  select ss.auth_user_id as id from public.student_sessions ss join auth.users u on u.id = ss.auth_user_id
  where ss.student_id in (select id from demo_students) and u.is_anonymous;`;

/** What removal would delete. Run inside a transaction (temp tables drop on commit). */
export function checkSql(fillerNicknames: string[]): string {
  return `${GATHER}
select 'schools' as what, count(*)::int as n, null as detail from demo_schools
union all select 'classes', count(*)::int, null from demo_classes
union all select 'students', count(*)::int, null from demo_students
union all select 'matches', count(*)::int, null from public.matches where student_id in (select id from demo_students)
union all select 'phones signed in', count(*)::int, null from demo_devices
union all select 'teachers whose school is the demo school', count(*)::int, null from public.teachers where school_id in (select id from demo_schools)
union all select 'students added by hand', count(*)::int, string_agg(nickname, ', ' order by nickname)
  from demo_students where nickname <> all (array[${fillerNicknames.map(lit).join(",") || "''"}]::text[]);`;
}

/**
 * Deletes every demo row, then checks nothing is left and raises (so the
 * transaction rolls back) if anything is. Real schools are never touched:
 * every delete is keyed to a school with is_demo = true.
 */
export const removeSql = `${GATHER}
delete from public.cup_matches where home_class in (select id from demo_classes) or away_class in (select id from demo_classes) or winner in (select id from demo_classes);
delete from public.cup_invites where to_class in (select id from demo_classes);
delete from public.students where id in (select id from demo_students);
delete from public.classes where id in (select id from demo_classes);
update public.teachers set school_id = null where school_id in (select id from demo_schools);
delete from public.schools where id in (select id from demo_schools);
delete from auth.users where id in (select id from demo_devices);
do $$ begin
  if exists (select 1 from public.schools where is_demo)
     or exists (select 1 from public.classes where id in (select id from demo_classes))
     or exists (select 1 from public.students where id in (select id from demo_students))
     or exists (select 1 from public.matches where student_id in (select id from demo_students))
     or exists (select 1 from public.student_stats where student_id in (select id from demo_students))
     or exists (select 1 from public.student_sessions where auth_user_id in (select id from demo_devices))
     or exists (select 1 from auth.users where id in (select id from demo_devices)) then
    raise exception 'Demo data is still there after removal. Nothing was changed.';
  end if;
end $$;`;
