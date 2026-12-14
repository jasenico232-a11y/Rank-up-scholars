"use client";

/** Reads used by the lobby, careers and ranks screens. RLS scopes every one. */
import { z } from "zod";
import { getBrowserClient } from "@/lib/supabase/browser";
import { jamaicaDate, weekStart } from "@/lib/rules/ranks";
import type { DayMatch } from "@/lib/rules/quests";
import { BoardRow, CareerRow, type Career } from "./schemas";

export async function fetchCareers(): Promise<Career[]> {
  const sb = getBrowserClient();
  if (!sb) return [];
  const { data, error } = await sb.from("careers").select("id, name, colour, data").order("name");
  if (error) throw error;
  return z.array(CareerRow).parse(data);
}

const TodayMatch = z.object({
  kind: z.string(),
  correct: z.number(),
  played_at: z.string(),
  match_answers: z.array(z.object({ position: z.number(), correct: z.boolean(), questions: z.object({ career_id: z.string().nullable() }).nullable() })),
});

/** Today's matches (Jamaica time) shaped for the quest rules. */
export async function fetchTodayMatches(studentId: string, dreamJob: string | null): Promise<DayMatch[]> {
  const sb = getBrowserClient();
  if (!sb) return [];
  const today = jamaicaDate(new Date());
  const since = new Date(Date.parse(`${today}T05:00:00Z`)).toISOString();
  const { data, error } = await sb
    .from("matches")
    .select("kind, correct, played_at, match_answers(position, correct, questions(career_id))")
    .eq("student_id", studentId)
    .gte("played_at", since);
  if (error) throw error;
  return z.array(TodayMatch).parse(data).map((m) => {
    const answers = [...m.match_answers].sort((a, b) => a.position - b.position);
    let streak = 0;
    let best = 0;
    for (const a of answers) {
      streak = a.correct ? streak + 1 : 0;
      best = Math.max(best, streak);
    }
    const dream = answers.filter((a) => a.correct && dreamJob && a.questions?.career_id === dreamJob).length;
    return { kind: m.kind, correct: m.correct, bestStreak: best, dreamJobCorrect: dream };
  });
}

export async function fetchBoard(): Promise<BoardRow[]> {
  const sb = getBrowserClient();
  if (!sb) return [];
  const { data, error } = await sb.from("class_board").select("id, nickname, avatar, title, rp, week_rp");
  if (error) throw error;
  return z.array(BoardRow).parse(data);
}

export const currentWeekStart = () => weekStart(new Date());
