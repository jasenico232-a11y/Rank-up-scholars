/**
 * Demo (filler) data, for showing RankUp before real classes exist.
 *
 *   pnpm seed:demo -- --teacher you@school.edu.jm   add the demo class
 *   pnpm demo:remove                                 show what removal would delete
 *   pnpm demo:remove -- --yes                        delete it all
 *
 * Needs DATABASE_URL. The teacher must have signed up on the site first;
 * the demo class is added to their classes. Removal deletes the demo
 * school, its classes, students, matches and the phones' anonymous
 * sign-ins, checks nothing is left, and rolls back if anything is.
 * Add --print to output SQL instead of running it.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Client } from "pg";
import { connect } from "./lib/db";
import { checkSql, removeSql, seedSql, type Demo } from "./lib/demo-sql";

const demo = JSON.parse(readFileSync(resolve(process.cwd(), "content/demo.json"), "utf8")) as Demo;
const fillerNames = demo.students.map((s) => s.nickname);

async function inTransaction<T>(db: Client, work: () => Promise<T>): Promise<T> {
  await db.query("begin");
  try {
    const out = await work();
    await db.query("commit");
    return out;
  } catch (e) {
    await db.query("rollback");
    throw e;
  }
}

type CheckRow = { what: string; n: number; detail: string | null };

async function check(db: Client): Promise<CheckRow[]> {
  // pg returns one result per statement; the summary is the last one.
  const results = (await db.query(checkSql(fillerNames))) as unknown as { rows: CheckRow[] }[];
  return results[results.length - 1].rows;
}

async function main() {
  const args = process.argv.slice(2);
  const remove = args.includes("--remove");
  const yes = args.includes("--yes");
  const includeAdded = args.includes("--include-added-students");

  if (args.includes("--print")) {
    // The check and the delete each gather the demo rows, so each gets its own transaction.
    if (remove) console.log(`begin;\n${checkSql(fillerNames)}\nrollback;${yes ? `\nbegin;\n${removeSql}\ncommit;` : "\n-- add --yes to print the delete"}`);
    else {
      const email = args[args.indexOf("--teacher") + 1];
      if (!email || email.startsWith("--")) throw new Error("Pass --teacher <email>.");
      console.log(`begin;\n${seedSql(demo, email)}\ncommit;`);
    }
    return;
  }

  const db = connect();
  await db.connect();
  try {
    if (!remove) {
      const at = args.indexOf("--teacher");
      const email = at >= 0 ? args[at + 1] : process.env.DEMO_TEACHER_EMAIL;
      if (!email) throw new Error("Pass --teacher <email of a teacher who signed up on the site>.");
      await inTransaction(db, () => db.query(seedSql(demo, email)));
      console.log(`Demo class ready. Students join with code ${demo.class.join_code} and the PINs in content/demo.json.`);
      return;
    }

    const rows = await inTransaction(db, () => check(db));
    console.log("Demo data found:");
    for (const r of rows) console.log(`  ${r.what}: ${r.n}${r.detail ? ` (${r.detail})` : ""}`);
    const added = rows.find((r) => r.what === "students added by hand");
    if (added && added.n > 0 && !includeAdded) {
      console.log(`\nSomeone added ${added.n} student(s) to a demo class by hand: ${added.detail}.`);
      console.log("If any of them are real children, move them to a real class first.");
      console.log("To delete them with the demo data, run again with --yes --include-added-students.");
      process.exitCode = 1;
      return;
    }
    if (!yes) {
      console.log("\nNothing deleted. Run again with --yes to delete all of this.");
      return;
    }
    await inTransaction(db, () => db.query(removeSql));
    const after = await inTransaction(db, () => check(db));
    if (after.some((r) => r.n > 0)) throw new Error("Demo data is still there after removal.");
    console.log("\nDemo data removed and checked: none left. Real schools were not touched.");
    const moved = rows.find((r) => r.what === "teachers whose school is the demo school")?.n ?? 0;
    if (moved > 0) console.log(`${moved} teacher(s) will pick their real school the next time they sign in.`);
  } finally {
    await db.end();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
