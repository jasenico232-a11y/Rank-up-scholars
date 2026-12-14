/**
 * Shapes of what the student screens read from Supabase. Every response is
 * parsed with these before use, so a surprise from the API shows up as a
 * clear error instead of a broken screen.
 */
import { z } from "zod";

export const ClassSettings = z
  .object({
    timer: z.number().int().min(0).max(60).catch(25),
    board: z.enum(["full", "top", "private"]).catch("full"),
    shop: z.boolean().catch(true),
    read: z.boolean().catch(true),
    calm_default: z.boolean().catch(false),
    lock_free_play: z.boolean().catch(false),
  })
  .partial()
  .transform((s) => ({
    timer: s.timer ?? 25,
    board: s.board ?? "full",
    shop: s.shop ?? true,
    read: s.read ?? true,
    calm_default: s.calm_default ?? false,
    lock_free_play: s.lock_free_play ?? false,
  }));
export type ClassSettings = z.infer<typeof ClassSettings>;

export const StudentRow = z.object({
  id: z.string().uuid(),
  class_id: z.string().uuid(),
  nickname: z.string(),
  avatar: z.unknown(),
  dream_job: z.string().nullable(),
  title: z.string().nullable(),
});

export const StatsRow = z.object({
  rp: z.number(),
  week_rp: z.number(),
  xp: z.number(),
  coins: z.number(),
  matches: z.number(),
  day_streak: z.number(),
  last_played: z.string().nullable(),
  best: z.record(z.string(), z.number()).catch({}),
});
export type Stats = z.infer<typeof StatsRow>;

export const ClassRow = z.object({ id: z.string().uuid(), name: z.string(), settings: ClassSettings });

export const CareerRow = z.object({
  id: z.string(),
  name: z.string(),
  colour: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  data: z
    .object({
      summary: z.string().optional(),
      outfit_line: z.string().optional(),
      level1_gear: z.record(z.string(), z.string()).optional(),
      guide: z.record(z.string(), z.unknown()).optional(),
    })
    .passthrough(),
});
export type Career = z.infer<typeof CareerRow>;

export const QuestionRow = z.object({
  id: z.string().uuid(),
  prompt: z.string(),
  options: z.array(z.string()).min(2).max(4),
  answer: z.number().int().min(0).max(3),
  explain: z.string().nullable(),
  topic: z.string().nullable(),
  career_id: z.string().nullable(),
});
export type Question = z.infer<typeof QuestionRow>;

export const MatchResult = z.object({
  match_id: z.string().uuid(),
  score: z.number(),
  correct: z.number(),
  total: z.number().optional(),
  rp: z.number(),
  xp: z.number(),
  coins: z.number(),
  personal_best: z.boolean().optional(),
  promoted: z.boolean(),
  repeat: z.boolean(),
});
export type MatchResult = z.infer<typeof MatchResult>;

export const BoardRow = z.object({
  id: z.string().uuid(),
  nickname: z.string(),
  avatar: z.unknown(),
  title: z.string().nullable(),
  rp: z.number(),
  week_rp: z.number(),
});
export type BoardRow = z.infer<typeof BoardRow>;
