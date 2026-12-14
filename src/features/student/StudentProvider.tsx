"use client";

/**
 * Loads the signed-in student (profile, stats, class, owned items) once for
 * every student screen, and sends devices that are not linked to /join.
 */
import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { getBrowserClient } from "@/lib/supabase/browser";
import { ClassRow, StatsRow, StudentRow, type ClassSettings, type Stats } from "./schemas";

export type StudentState = {
  id: string;
  nickname: string;
  avatar: unknown;
  dreamJob: string | null;
  title: string | null;
  className: string;
  settings: ClassSettings;
  stats: Stats;
  owned: Set<string>;
};

type Ctx = { student: StudentState; refresh: () => Promise<void> };
const StudentContext = createContext<Ctx | null>(null);

export function useStudent(): Ctx {
  const ctx = useContext(StudentContext);
  if (!ctx) throw new Error("useStudent must be inside StudentProvider");
  return ctx;
}

async function loadStudent(): Promise<StudentState | "unlinked"> {
  const sb = getBrowserClient();
  if (!sb) return "unlinked";
  const { data: auth } = await sb.auth.getUser();
  if (!auth.user) return "unlinked";
  const link = await sb.from("student_sessions").select("student_id").eq("auth_user_id", auth.user.id).maybeSingle();
  if (link.error) throw link.error;
  if (!link.data) return "unlinked";
  const sid = z.string().uuid().parse(link.data.student_id);
  const [me, stats, inv] = await Promise.all([
    sb.from("students").select("id, class_id, nickname, avatar, dream_job, title").eq("id", sid).single(),
    sb.from("student_stats").select("rp, week_rp, xp, coins, matches, day_streak, last_played, best").eq("student_id", sid).single(),
    sb.from("inventory").select("item_id").eq("student_id", sid),
  ]);
  if (me.error) throw me.error;
  if (stats.error) throw stats.error;
  const student = StudentRow.parse(me.data);
  const cls = await sb.from("classes").select("id, name, settings").eq("id", student.class_id).single();
  if (cls.error) throw cls.error;
  const klass = ClassRow.parse(cls.data);
  return {
    id: student.id,
    nickname: student.nickname,
    avatar: student.avatar,
    dreamJob: student.dream_job,
    title: student.title,
    className: klass.name,
    settings: klass.settings,
    stats: StatsRow.parse(stats.data),
    owned: new Set((inv.data ?? []).map((r) => String(r.item_id))),
  };
}

export function StudentProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const router = useRouter();
  const [student, setStudent] = useState<StudentState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const s = await loadStudent();
      if (s === "unlinked") router.replace("/join");
      else setStudent(s);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }, [router]);

  useEffect(() => {
    // Loading on mount is the point of this provider.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
  }, [refresh]);

  if (error) {
    return (
      <div className="mx-auto max-w-md p-6 text-center">
        <p className="font-display text-2xl">We could not load your player.</p>
        <p className="mt-2 text-mute">Check your data and try again.</p>
        <button className="mt-4 underline" onClick={() => { setError(null); void refresh(); }}>
          Try again
        </button>
      </div>
    );
  }
  if (!student) return <>{fallback}</>;
  return <StudentContext.Provider value={{ student, refresh }}>{children}</StudentContext.Provider>;
}
