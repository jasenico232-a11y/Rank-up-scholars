import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getServerClient } from "@/lib/supabase/server";

/**
 * The teacher data access layer. Every teacher page and action starts here:
 * it checks the session on the server (getUser asks Supabase, so a forged
 * cookie fails), refuses student devices, and loads the teacher row.
 * Row level security still guards every query made with `sb`.
 */
export const TeacherRow = z.object({
  id: z.string().uuid(),
  display_name: z.string(),
  school_id: z.string().uuid().nullable(),
  schools: z.object({ name: z.string() }).nullable(),
});
export type Teacher = z.infer<typeof TeacherRow>;

export type TeacherSession = { sb: SupabaseClient; userId: string; email: string | null; teacher: Teacher | null };

/** For pages: sends signed-out visitors and students away. */
export async function requireTeacherPage(): Promise<TeacherSession> {
  const s = await loadSession();
  if (s === "signed-out") redirect("/teacher/sign-in");
  if (s === "student") redirect("/play");
  return s;
}

/** For actions: returns null instead of redirecting, so callers can return a typed error. */
export async function teacherForAction(): Promise<(TeacherSession & { teacher: Teacher }) | null> {
  const s = await loadSession();
  if (typeof s === "string" || !s.teacher) return null;
  return s as TeacherSession & { teacher: Teacher };
}

/** For onboarding: a signed-in, non-student user who may not have a teacher row yet. */
export async function signedInAdult(): Promise<TeacherSession | null> {
  const s = await loadSession();
  return typeof s === "string" ? null : s;
}

async function loadSession(): Promise<TeacherSession | "signed-out" | "student"> {
  const sb = await getServerClient();
  if (!sb) return "signed-out";
  const { data, error } = await sb.auth.getUser();
  if (error || !data.user) return "signed-out";
  if (data.user.is_anonymous) return "student";
  const row = await sb.from("teachers").select("id, display_name, school_id, schools(name)").eq("id", data.user.id).maybeSingle();
  const parsed = row.data ? TeacherRow.safeParse(row.data) : null;
  return { sb, userId: data.user.id, email: data.user.email ?? null, teacher: parsed?.success ? parsed.data : null };
}
