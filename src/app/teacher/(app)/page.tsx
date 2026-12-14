import type { Metadata } from "next";
import Link from "next/link";
import { z } from "zod";
import { CreateClass } from "@/features/teacher/CreateClass";
import { requireTeacherPage } from "@/features/teacher/session";
import { jamaicaDate, weekStart } from "@/lib/rules/ranks";

export const metadata: Metadata = { title: "Your classes" };

const ClassLine = z.object({
  id: z.string().uuid(),
  name: z.string(),
  grade: z.number().nullable(),
  join_code: z.string(),
  students: z.array(z.object({ count: z.number() })),
});
const Active = z.array(z.object({ students: z.object({ class_id: z.string().uuid() }) }));

export default async function TeacherHome() {
  const { sb, userId } = await requireTeacherPage();
  const since = jamaicaDate(weekStart(new Date()));
  const [classes, active] = await Promise.all([
    sb
      .from("classes")
      .select("id, name, grade, join_code, students(count), class_teachers!inner(teacher_id)")
      .eq("class_teachers.teacher_id", userId)
      .is("archived_at", null)
      .is("students.archived_at", null)
      .order("created_at"),
    sb.from("student_stats").select("students!inner(class_id)").gte("last_played", since),
  ]);
  const list = z.array(ClassLine).catch([]).parse(classes.data ?? []);
  const activeBy = new Map<string, number>();
  for (const a of Active.catch([]).parse(active.data ?? [])) activeBy.set(a.students.class_id, (activeBy.get(a.students.class_id) ?? 0) + 1);

  return (
    <div className="grid gap-6">
      <h1 className="text-4xl">Your classes</h1>
      {list.length > 0 && (
        <ul className="grid gap-3 min-[700px]:grid-cols-2">
          {list.map((c) => {
            const count = c.students[0]?.count ?? 0;
            return (
              <li key={c.id}>
                <Link href={`/teacher/classes/${c.id}`} className="block rounded-card border border-line bg-panel p-5 hover:border-mute/60">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-2xl">{c.name}</p>
                      <p className="text-mute">{c.grade ? `Grade ${c.grade}` : "Any grade"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-extrabold tracking-wide text-mute uppercase">Join code</p>
                      <p className="font-display text-2xl tracking-[.15em] text-gold">{c.join_code}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm">
                    {count} {count === 1 ? "student" : "students"}, {activeBy.get(c.id) ?? 0} played this week
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <CreateClass first={list.length === 0} />
    </div>
  );
}
