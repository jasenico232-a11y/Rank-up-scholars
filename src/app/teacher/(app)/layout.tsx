import { z } from "zod";
import { NotConnected } from "@/components/NotConnected";
import { Onboarding } from "@/features/teacher/Onboarding";
import { requireTeacherPage } from "@/features/teacher/session";
import { TeacherBar } from "@/features/teacher/TeacherBar";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const School = z.object({ id: z.string().uuid(), name: z.string(), parish: z.string().nullable() });

export default async function TeacherLayout({ children }: LayoutProps<"/teacher">) {
  if (!isSupabaseConfigured()) return <NotConnected />;
  const { sb, teacher } = await requireTeacherPage();
  if (!teacher?.school_id) {
    const { data } = await sb.rpc("school_choices");
    return <Onboarding schools={z.array(School).catch([]).parse(data ?? [])} />;
  }
  return (
    <>
      <TeacherBar name={teacher.display_name} school={teacher.schools?.name ?? null} />
      <main className="mx-auto w-full max-w-5xl px-4 py-6">{children}</main>
    </>
  );
}
