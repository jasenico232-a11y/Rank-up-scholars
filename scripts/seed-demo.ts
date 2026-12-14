/**
 * Demo data: one demo school and class with filler students and numbers
 * from content/demo.json, so people can see RankUp working before real
 * classes exist. Everything hangs off a school with is_demo = true.
 *
 *   DATABASE_URL=... pnpm seed:demo -- --teacher you@school.edu.jm
 *   DATABASE_URL=... pnpm demo:remove
 *
 * The teacher must have signed up on the site first; the demo class is
 * added to their classes. Add --print to output the SQL instead of running it.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { connect, stableId } from "./lib/db";
import { jsonb, lit } from "./lib/sql";

type DemoStudent = { nickname: string; pin: string; rp: number; week_rp: number; xp: number; coins: number; dream_job?: string; avatar: Record<string, string> };
type Demo = { school: string; class: { name: string; grade: number; join_code: string }; students: DemoStudent[] };

const SCHOOL_ID = stableId("school:demo");
const CLASS_ID = stableId("class:demo");

export const removeSql = `
delete from public.students where class_id in (select id from public.classes where school_id in (select id from public.schools where is_demo));
delete from public.classes where school_id in (select id from public.schools where is_demo);
update public.teachers set school_id = null where school_id in (select id from public.schools where is_demo);
delete from public.schools where is_demo;`;

function seedSql(demo: Demo, teacherEmail: string): string {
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

async function main() {
  const args = process.argv.slice(2);
  const remove = args.includes("--remove");
  const print = args.includes("--print");
  let sql: string;
  if (remove) {
    sql = removeSql;
  } else {
    const at = args.indexOf("--teacher");
    const email = at >= 0 ? args[at + 1] : process.env.DEMO_TEACHER_EMAIL;
    if (!email) {
      console.error("Pass --teacher <email of a teacher who signed up on the site>.");
      process.exit(1);
    }
    const demo = JSON.parse(readFileSync(resolve(process.cwd(), "content/demo.json"), "utf8")) as Demo;
    sql = seedSql(demo, email);
  }
  if (print) {
    console.log(`begin;\n${sql}\ncommit;`);
    return;
  }
  const db = connect();
  await db.connect();
  try {
    await db.query("begin");
    await db.query(sql);
    await db.query("commit");
    console.log(remove ? "Demo data removed." : "Demo class ready. Students join with code DEMO4C and the PINs in content/demo.json.");
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    await db.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
