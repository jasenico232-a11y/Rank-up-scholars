"use client";

/**
 * Picks questions for a match and shuffles the options on the device.
 * Picked answers are sent back as the original option index, so the
 * server can score them against the stored key.
 */
import { z } from "zod";
import { getBrowserClient } from "@/lib/supabase/browser";
import { QuestionRow, type Question } from "@/features/student/schemas";

export type MatchMode = "reading" | "maths" | "career" | "weak";
export type PlayQuestion = { id: string; prompt: string; explain: string | null; topic: string | null; options: { text: string; original: number }[]; answer: number };

export const MATCH_LENGTH = 8;

export function shuffle<T>(list: readonly T[]): T[] {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function prepare(q: Question): PlayQuestion {
  const options = shuffle(q.options.map((text, original) => ({ text, original })));
  return { id: q.id, prompt: q.prompt, explain: q.explain, topic: q.topic, options, answer: q.answer };
}

const COLUMNS = "id, prompt, options, answer, explain, topic, career_id";

async function packIds(mode: Exclude<MatchMode, "weak">): Promise<string[]> {
  const sb = getBrowserClient();
  if (!sb) return [];
  const q = sb.from("packs").select("id");
  const { data, error } = mode === "career" ? await q.eq("kind", "career") : await q.eq("kind", "core").eq("subject", mode);
  if (error) throw error;
  return (data ?? []).map((r) => String(r.id));
}

export async function loadQuestions(mode: MatchMode, studentId: string): Promise<PlayQuestion[]> {
  const sb = getBrowserClient();
  if (!sb) return [];
  let rows: unknown[] = [];
  if (mode === "weak") {
    const stats = await sb.from("topic_stats").select("topic, misses, attempts, correct").eq("student_id", studentId);
    if (stats.error) throw stats.error;
    const all = stats.data ?? [];
    const weak = all.filter((t) => t.misses > 0).sort((a, b) => b.misses - a.misses).slice(0, 3).map((t) => String(t.topic));
    const good = all.filter((t) => t.misses === 0 && t.attempts > 0).map((t) => String(t.topic));
    const topics = [...weak, ...(good.length ? [good[Math.floor(Math.random() * good.length)]] : [])];
    if (weak.length === 0) return [];
    const res = await sb.from("questions").select(COLUMNS).in("topic", topics).limit(200);
    if (res.error) throw res.error;
    rows = res.data ?? [];
  } else {
    const ids = await packIds(mode);
    if (ids.length === 0) return [];
    const res = await sb.from("questions").select(COLUMNS).in("pack_id", ids).limit(500);
    if (res.error) throw res.error;
    rows = res.data ?? [];
  }
  const parsed = z.array(QuestionRow).parse(rows);
  return shuffle(parsed).slice(0, MATCH_LENGTH).map(prepare);
}
