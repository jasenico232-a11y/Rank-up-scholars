import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { RosterRow } from "./schemas";
import type { TeacherSession } from "./session";
import { ClassSettings } from "@/features/student/schemas";

const ClassDetail = z.object({ id: z.string().uuid(), name: z.string(), grade: z.number().nullable(), join_code: z.string(), settings: ClassSettings });
export type ClassDetail = z.infer<typeof ClassDetail>;

/** One class the teacher teaches, with its roster. 404 for anything else. */
export async function loadClass(sb: TeacherSession["sb"], rawId: string) {
  const id = z.string().uuid().safeParse(rawId);
  if (!id.success) notFound();
  const [cls, roster] = await Promise.all([
    sb.from("classes").select("id, name, grade, join_code, settings").eq("id", id.data).maybeSingle(),
    sb.rpc("class_students", { p_class: id.data }),
  ]);
  const parsed = ClassDetail.safeParse(cls.data);
  if (!parsed.success) notFound();
  return { cls: parsed.data, roster: z.array(RosterRow).parse(roster.data ?? []) };
}
