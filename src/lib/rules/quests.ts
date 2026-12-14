/**
 * Daily quests from docs/02-game-rules.md. Progress is worked out from the
 * day's finished matches, so nothing extra needs storing to show it.
 */

export const QUEST_COINS = 30;
export const ALL_QUESTS_BONUS = 50;

export type QuestKey = "matches" | "correct" | "streak3" | "goal" | "review" | "cup";

export const QUESTS: { key: QuestKey; name: string; goal: number }[] = [
  { key: "matches", name: "Finish 2 matches", goal: 2 },
  { key: "correct", name: "Get 12 answers right", goal: 12 },
  { key: "streak3", name: "Hit a 3 answer streak", goal: 1 },
  { key: "goal", name: "Answer 3 questions for your dream job", goal: 3 },
  { key: "review", name: "Play a weak spots match", goal: 1 },
  { key: "cup", name: "Play a Cup match", goal: 1 },
];

export type DayMatch = {
  kind: string;
  correct: number;
  bestStreak: number;
  /** Right answers on questions tagged with the student's dream job. */
  dreamJobCorrect: number;
};

export type QuestProgress = { key: QuestKey; name: string; goal: number; value: number; done: boolean };

export function questProgress(matches: DayMatch[], opts: { inCup: boolean }): QuestProgress[] {
  const value: Record<QuestKey, number> = {
    matches: matches.length,
    correct: matches.reduce((n, m) => n + m.correct, 0),
    streak3: matches.some((m) => m.bestStreak >= 3) ? 1 : 0,
    goal: matches.reduce((n, m) => n + m.dreamJobCorrect, 0),
    review: matches.filter((m) => m.kind === "review").length,
    cup: matches.filter((m) => m.kind === "cup").length,
  };
  return QUESTS.filter((q) => q.key !== "cup" || opts.inCup).map((q) => {
    const v = Math.min(q.goal, value[q.key]);
    return { ...q, value: v, done: v >= q.goal };
  });
}

/** Day streak: +1 for a consecutive day, back to 1 after a gap. Dates are YYYY-MM-DD. */
export function nextDayStreak(streak: number, lastPlayed: string | null, today: string): number {
  if (lastPlayed === today) return Math.max(1, streak);
  if (!lastPlayed) return 1;
  const gap = Math.round((Date.parse(today) - Date.parse(lastPlayed)) / 86_400_000);
  return gap === 1 ? streak + 1 : 1;
}
