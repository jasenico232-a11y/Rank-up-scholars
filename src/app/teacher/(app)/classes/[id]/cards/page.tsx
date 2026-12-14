import type { Metadata } from "next";
import { z } from "zod";
import { CardSheet } from "@/features/teacher/CardSheet";
import { loadClass } from "@/features/teacher/classData";
import { requireTeacherPage } from "@/features/teacher/session";

export const metadata: Metadata = { title: "Login cards" };

export default async function CardsPage({ params, searchParams }: PageProps<"/teacher/classes/[id]/cards">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { sb } = await requireTeacherPage();
  const { cls, roster } = await loadClass(sb, id);
  const active = roster.filter((r) => !r.archived);
  const wanted = z.string().uuid().safeParse(sp.student);
  const single = wanted.success ? active.find((r) => r.id === wanted.data) : undefined;
  return (
    <CardSheet
      classId={cls.id}
      className={cls.name}
      joinCode={cls.join_code}
      missing={active.filter((r) => !r.has_card).map((r) => r.id)}
      total={active.length}
      one={single ? { id: single.id, nickname: single.nickname } : null}
    />
  );
}
