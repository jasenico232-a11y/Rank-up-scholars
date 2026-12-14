/**
 * Match scoring rules from docs/02-game-rules.md. Pure functions only.
 *
 * The database's submit_match implements the same numbers; the client uses
 * these to preview a score while the server's answer is on its way, and
 * offline play (phase 6) will use them for pending results. The server's
 * numbers always win.
 */

export const BASE_POINTS = 100;
export const SPEED_BONUS_MAX = 50;
export const SPEED_BONUS_TIMER_OFF = 25;
export const STREAK_BONUS_STEP = 20;
export const STREAK_BONUS_CAP = 80;

/** Ranked matches per day at full RP, then at half RP. */
export const FULL_RP_MATCHES = 4;
export const HALF_RP_MATCHES = 8;

export const LIVE_PLACEMENT_BONUS = [12, 9, 7, 5, 3] as const;

/**
 * Answers faster than this earn no speed bonus (guessing or automation).
 * Not in docs/02, but submit_match applies it and the doc's worked example
 * (440 points) only adds up with it.
 */
export const MIN_SPEED_MS = 800;

export type AnswerInput = {
  correct: boolean;
  /** Milliseconds from showing the question to the answer. */
  ms: number;
};

/** Points for one right answer. `streak` counts this answer. */
export function answerPoints(opts: { correct: boolean; timerSeconds: number; ms: number; streak: number }): number {
  if (!opts.correct) return 0;
  let speed = SPEED_BONUS_TIMER_OFF;
  if (opts.timerSeconds > 0) {
    const left = Math.max(0, opts.timerSeconds - opts.ms / 1000);
    speed = opts.ms < MIN_SPEED_MS ? 0 : Math.round((SPEED_BONUS_MAX * left) / opts.timerSeconds);
  }
  const streakBonus = Math.min(STREAK_BONUS_CAP, STREAK_BONUS_STEP * Math.max(0, opts.streak - 1));
  return BASE_POINTS + speed + streakBonus;
}

export type MatchTotals = {
  score: number;
  correct: number;
  total: number;
  bestStreak: number;
  /** Points per answer, in order, for the "+125" pops. */
  perAnswer: number[];
};

/** Scores a whole match answer by answer, tracking the streak. */
export function scoreMatch(answers: AnswerInput[], timerSeconds: number): MatchTotals {
  let streak = 0;
  let bestStreak = 0;
  let score = 0;
  let correct = 0;
  const perAnswer: number[] = [];
  for (const a of answers) {
    streak = a.correct ? streak + 1 : 0;
    bestStreak = Math.max(bestStreak, streak);
    const pts = answerPoints({ correct: a.correct, timerSeconds, ms: a.ms, streak });
    if (a.correct) correct += 1;
    score += pts;
    perAnswer.push(pts);
  }
  return { score, correct, total: answers.length, bestStreak, perAnswer };
}

/**
 * Rank points for one match, before the daily cap.
 * `livePlace` is 1-based and only set for live class matches.
 */
export function matchRp(opts: { correct: number; total: number; personalBest: boolean; livePlace?: number }): number {
  const accuracy = opts.total > 0 ? opts.correct / opts.total : 0;
  let rp = 3 * opts.correct;
  if (accuracy >= 0.75) rp += 6;
  if (opts.personalBest) rp += 10;
  if (opts.livePlace !== undefined) rp += LIVE_PLACEMENT_BONUS[opts.livePlace - 1] ?? 1;
  return rp;
}

/**
 * Applies the anti-grind rule. `rankedMatchesBefore` is how many ranked
 * matches the student already finished today (Jamaica time).
 */
export function cappedRp(rp: number, rankedMatchesBefore: number): number {
  const n = rankedMatchesBefore + 1;
  if (n <= FULL_RP_MATCHES) return rp;
  if (n <= HALF_RP_MATCHES) return Math.floor(rp / 2);
  return 0;
}

export const xpForScore = (score: number) => Math.round(score / 10);
export const levelForXp = (totalXp: number) => 1 + Math.floor(Math.sqrt(Math.max(0, totalXp) / 60));
/** Total XP needed to reach `level`. */
export const xpForLevel = (level: number) => 60 * (level - 1) ** 2;
export const coinsForMatch = (correct: number) => 20 + 5 * correct;
export const CAREER_PASS_REPEAT_COINS = 40;

/** Mastery percent, or null when a topic has fewer than 3 attempts. */
export function mastery(attempts: number, correct: number): number | null {
  return attempts >= 3 ? Math.round((100 * correct) / attempts) : null;
}

/** Weak spot counter: +1 on a miss, -1 on a hit, never below 0. */
export const nextMisses = (misses: number, correct: boolean) => (correct ? Math.max(0, misses - 1) : misses + 1);
