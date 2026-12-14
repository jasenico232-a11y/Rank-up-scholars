/**
 * Loads the core content into the database: Newell High, the 11 careers
 * with their ladders, one career pack with every career question, and the
 * core reading and maths packs. Safe to run again; rows are upserted by
 * stable ids. Usage: DATABASE_URL=... pnpm seed
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { connect, stableId } from "./lib/db";

type Q = { question: string; options: string[]; answer: number; explain?: string; career?: string; topic?: string };
type Level = { level: number; title: string; intro: string; gear: Record<string, string>; pass_mark: number; skill_gate: unknown; questions: Q[] };
type Career = { id: string; name: string; colour: string; ladder: Level[] } & Record<string, unknown>;

const read = <T>(path: string): T => JSON.parse(readFileSync(resolve(process.cwd(), path), "utf8")) as T;

export const NEWELL_ID = stableId("school:newell");
export const PACK_IDS = { career: stableId("pack:career"), reading: stableId("pack:reading"), maths: stableId("pack:maths") };

async function main() {
  const { careers } = read<{ careers: Career[] }>("content/careers.json");
  const core = read<{ reading: Q[]; maths: Q[] }>("content/questions-core.json");
  const db = connect();
  await db.connect();
  try {
    await db.query("begin");
    await db.query(
      `insert into public.schools (id, name, parish) values ($1, 'Newell High School', 'St. Elizabeth')
       on conflict (id) do update set name = excluded.name, parish = excluded.parish`,
      [NEWELL_ID],
    );

    for (const c of careers) {
      const { ladder, id, name, colour, ...data } = c;
      await db.query(
        `insert into public.careers (id, name, colour, data) values ($1, $2, $3, $4)
         on conflict (id) do update set name = excluded.name, colour = excluded.colour, data = excluded.data`,
        [id, name, colour, data],
      );
      for (const l of ladder) {
        await db.query(
          `insert into public.career_levels (career_id, level, title, intro, gear, pass_mark, skill_gate)
           values ($1, $2, $3, $4, $5, $6, $7)
           on conflict (career_id, level) do update set title = excluded.title, intro = excluded.intro,
             gear = excluded.gear, pass_mark = excluded.pass_mark, skill_gate = excluded.skill_gate`,
          [id, l.level, l.title, l.intro, l.gear, l.pass_mark, l.skill_gate ?? null],
        );
      }
    }

    const packs: [string, string, string][] = [
      [PACK_IDS.career, "Career Ops", "career"],
      [PACK_IDS.reading, "Word Power", "core"],
      [PACK_IDS.maths, "Number Rush", "core"],
    ];
    for (const [id, title, kind] of packs) {
      await db.query(
        `insert into public.packs (id, kind, title, subject, ranked) values ($1, $2, $3, $4, true)
         on conflict (id) do update set title = excluded.title, subject = excluded.subject`,
        [id, kind, title, id === PACK_IDS.maths ? "maths" : id === PACK_IDS.reading ? "reading" : "careers"],
      );
    }

    const upsertQ = (id: string, pack: string, q: Q, careerId: string | null, level: number | null) =>
      db.query(
        `insert into public.questions (id, pack_id, career_id, career_level, topic, prompt, options, answer, explain, status, source, approved_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'approved', 'core', now())
         on conflict (id) do update set career_id = excluded.career_id, career_level = excluded.career_level,
           topic = excluded.topic, prompt = excluded.prompt, options = excluded.options,
           answer = excluded.answer, explain = excluded.explain, status = 'approved'`,
        [id, pack, careerId, level, q.topic ?? null, q.question, JSON.stringify(q.options), q.answer, q.explain ?? null],
      );

    let careerCount = 0;
    for (const c of careers) {
      for (const l of c.ladder) {
        for (const [i, q] of l.questions.entries()) {
          await upsertQ(stableId(`q:${c.id}:${l.level}:${i}`), PACK_IDS.career, q, c.id, l.level);
          careerCount += 1;
        }
      }
    }
    // Core questions carry a career tag so right answers grow career skill points.
    for (const subject of ["reading", "maths"] as const) {
      for (const [i, q] of core[subject].entries()) {
        const careerId = q.career && careers.some((c) => c.id === q.career) ? q.career : null;
        await upsertQ(stableId(`q:${subject}:${i}`), PACK_IDS[subject], q, careerId, null);
      }
    }
    await db.query("commit");
    console.log(`Seeded ${careers.length} careers, ${careerCount} career questions, ${core.reading.length} reading and ${core.maths.length} maths questions.`);
  } catch (e) {
    await db.query("rollback");
    throw e;
  } finally {
    await db.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
