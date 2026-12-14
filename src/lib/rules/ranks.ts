/**
 * Tiers, divisions and the weekly clock from docs/02-game-rules.md.
 */

export const TIERS = [
  { name: "Bronze", colour: "#d0844e" },
  { name: "Silver", colour: "#c4d0db" },
  { name: "Gold", colour: "#ffc93c" },
  { name: "Platinum", colour: "#4fd8c8" },
  { name: "Diamond", colour: "#86bcff" },
  { name: "Legend", colour: "#ff5d4a" },
] as const;

export const RP_PER_TIER = 300;
export const RP_PER_DIVISION = 100;
const DIVISIONS = ["III", "II", "I"] as const;

export type Rank = {
  tier: number;
  tierName: (typeof TIERS)[number]["name"];
  colour: string;
  division: (typeof DIVISIONS)[number] | null;
  /** Percent toward the next division (100 at Legend). */
  progress: number;
  label: string;
};

export function rankOf(rpInput: number): Rank {
  const rp = Math.max(0, Math.floor(rpInput));
  const tier = Math.min(5, Math.floor(rp / RP_PER_TIER));
  const inTier = rp - tier * RP_PER_TIER;
  const division = tier === 5 ? null : DIVISIONS[Math.min(2, Math.floor(inTier / RP_PER_DIVISION))];
  const progress = tier === 5 ? 100 : inTier % RP_PER_DIVISION;
  const t = TIERS[tier];
  return { tier, tierName: t.name, colour: t.colour, division, progress, label: division ? `${t.name} ${division}` : t.name };
}

/** Jamaica is UTC-5 all year. */
const JAMAICA_OFFSET_MS = -5 * 60 * 60 * 1000;

/** The Jamaica calendar date (YYYY-MM-DD) for a moment. */
export function jamaicaDate(at: Date): string {
  return new Date(at.getTime() + JAMAICA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Monday 00:00 Jamaica time of the week containing `at`, as a UTC Date. */
export function weekStart(at: Date): Date {
  const local = new Date(at.getTime() + JAMAICA_OFFSET_MS);
  const daysSinceMonday = (local.getUTCDay() + 6) % 7;
  const mondayLocal = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - daysSinceMonday);
  return new Date(mondayLocal - JAMAICA_OFFSET_MS);
}

/** Whole days left before the weekly reset (1 on Sunday). */
export function daysLeftInWeek(at: Date): number {
  const next = weekStart(at).getTime() + 7 * 86_400_000;
  return Math.max(1, Math.ceil((next - at.getTime()) / 86_400_000));
}
