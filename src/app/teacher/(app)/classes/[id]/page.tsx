import type { Metadata } from "next";
import { z } from "zod";
import { LinkButton } from "@/components/ui/Button";
import { AddStudents } from "@/features/teacher/AddStudents";
import { ClassRulesForm } from "@/features/teacher/ClassRulesForm";
import { loadClass } from "@/features/teacher/classData";
import { Roster } from "@/features/teacher/Roster";
import { requireTeacherPage } from "@/features/teacher/session";

export const metadata: Metadata = { title: "Class" };

const Private = z.array(z.object({ student_id: z.string().uuid(), real_name: z.string().nullable() }));

export default async function ClassPage({ params }: PageProps<"/teacher/classes/[id]">) {
  const { id } = await params;
  const { sb } = await requireTeacherPage();
  const { cls, roster } = await loadClass(sb, id);
  const priv = await sb.from("student_private").select("student_id, real_name").in("student_id", roster.map((r) => r.id));
  const realNames: Record<string, string> = {};
  for (const p of Private.catch([]).parse(priv.data ?? [])) if (p.real_name) realNames[p.student_id] = p.real_name;
  const noCard = roster.filter((r) => !r.archived && !r.has_card).length;

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-mute">{cls.grade ? `Grade ${cls.grade}` : "Any grade"}</p>
          <h1 className="text-4xl">{cls.name}</h1>
        </div>
        <div className="rounded-card border border-gold/40 bg-gold/10 px-5 py-3 text-center">
          <p className="text-xs font-extrabold tracking-wide text-mute uppercase">Join code</p>
          <p className="font-display text-4xl tracking-[.2em] text-gold">{cls.join_code}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <LinkButton href={`/teacher/classes/${cls.id}/cards`} tone="gold">
          Print login cards{noCard ? ` (${noCard} need one)` : ""}
        </LinkButton>
        <LinkButton href="/teacher" tone="ghost">All classes</LinkButton>
      </div>
      <AddStudents classId={cls.id} />
      <Roster classId={cls.id} rows={roster} realNames={realNames} />
      <ClassRulesForm classId={cls.id} initial={cls.settings} />
    </div>
  );
}
