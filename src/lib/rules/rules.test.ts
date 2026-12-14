import { describe, expect, it } from "vitest";
import {
  answerPoints, cappedRp, coinsForMatch, daysLeftInWeek, jamaicaDate, levelForXp, mastery, matchRp,
  nextDayStreak, nextMisses, questProgress, rankOf, scoreMatch, weekStart, xpForScore,
} from ".";

describe("answer points", () => {
  it("adds speed and streak bonuses to a right answer", () => {
    expect(answerPoints({ correct: true, timerSeconds: 25, ms: 1000, streak: 1 })).toBe(148);
    expect(answerPoints({ correct: true, timerSeconds: 25, ms: 15000, streak: 2 })).toBe(100 + 20 + 20);
    expect(answerPoints({ correct: true, timerSeconds: 0, ms: 4000, streak: 1 })).toBe(125);
  });
  it("gives no speed bonus under 0.8 s or after time runs out", () => {
    expect(answerPoints({ correct: true, timerSeconds: 25, ms: 500, streak: 1 })).toBe(100);
    expect(answerPoints({ correct: true, timerSeconds: 25, ms: 30000, streak: 1 })).toBe(100);
  });
  it("caps the streak bonus at 80", () => {
    expect(answerPoints({ correct: true, timerSeconds: 0, ms: 3000, streak: 9 })).toBe(100 + 25 + 80);
  });
  it("gives nothing for a wrong answer or timeout", () => {
    expect(answerPoints({ correct: false, timerSeconds: 25, ms: 5000, streak: 3 })).toBe(0);
  });
});

describe("the worked example in docs/02", () => {
  // 3 right of 4, timer 25 s, right answers after 5 s, 5 s and 0.5 s.
  const answers = [
    { correct: true, ms: 5000 },
    { correct: true, ms: 5000 },
    { correct: true, ms: 500 },
    { correct: false, ms: 5000 },
  ];
  const m = scoreMatch(answers, 25);
  it("scores 440 points and 25 RP on a first match", () => {
    expect(m.perAnswer).toEqual([140, 160, 140, 0]);
    expect(m.score).toBe(440);
    expect(cappedRp(matchRp({ correct: m.correct, total: m.total, personalBest: true }), 0)).toBe(25);
  });
});

describe("rank points", () => {
  it("3 per right answer, +6 at 75% accuracy, +10 for a best", () => {
    expect(matchRp({ correct: 3, total: 4, personalBest: true })).toBe(25);
    expect(matchRp({ correct: 2, total: 4, personalBest: false })).toBe(6);
  });
  it("adds the live placement bonus", () => {
    expect(matchRp({ correct: 0, total: 8, personalBest: false, livePlace: 1 })).toBe(12);
    expect(matchRp({ correct: 0, total: 8, personalBest: false, livePlace: 9 })).toBe(1);
  });
  it("halves matches 5 to 8 and gives 0 from the ninth", () => {
    expect(cappedRp(25, 0)).toBe(25);
    expect(cappedRp(25, 3)).toBe(25);
    expect(cappedRp(25, 4)).toBe(12);
    expect(cappedRp(25, 7)).toBe(12);
    expect(cappedRp(25, 8)).toBe(0);
  });
});

describe("tiers and divisions", () => {
  it("maps RP to tier, division and progress", () => {
    expect(rankOf(0)).toMatchObject({ tierName: "Bronze", division: "III", progress: 0 });
    expect(rankOf(250)).toMatchObject({ tierName: "Bronze", division: "I", progress: 50 });
    expect(rankOf(300)).toMatchObject({ tierName: "Silver", division: "III", label: "Silver III" });
    expect(rankOf(1499)).toMatchObject({ tierName: "Diamond", division: "I", progress: 99 });
    expect(rankOf(1500)).toMatchObject({ tierName: "Legend", division: null, progress: 100, label: "Legend" });
    expect(rankOf(99999).tier).toBe(5);
  });
});

describe("xp, level and coins", () => {
  it("follows the formulas", () => {
    expect(xpForScore(440)).toBe(44);
    expect(levelForXp(0)).toBe(1);
    expect(levelForXp(59)).toBe(1);
    expect(levelForXp(60)).toBe(2);
    expect(levelForXp(240)).toBe(3);
    expect(coinsForMatch(3)).toBe(35);
  });
  it("mastery needs 3 attempts", () => {
    expect(mastery(2, 2)).toBeNull();
    expect(mastery(3, 2)).toBe(67);
  });
  it("weak spot misses never go below 0", () => {
    expect(nextMisses(0, true)).toBe(0);
    expect(nextMisses(2, false)).toBe(3);
  });
});

describe("Jamaica time", () => {
  it("rolls the day at midnight UTC-5", () => {
    expect(jamaicaDate(new Date("2027-01-19T04:59:00Z"))).toBe("2027-01-18");
    expect(jamaicaDate(new Date("2027-01-19T05:00:00Z"))).toBe("2027-01-19");
  });
  it("starts the week on Monday", () => {
    // Wednesday 20 Jan 2027, 10:00 Jamaica.
    expect(weekStart(new Date("2027-01-20T15:00:00Z")).toISOString()).toBe("2027-01-18T05:00:00.000Z");
    // Sunday 24 Jan 2027 23:00 Jamaica still belongs to that week.
    expect(weekStart(new Date("2027-01-25T04:00:00Z")).toISOString()).toBe("2027-01-18T05:00:00.000Z");
    expect(daysLeftInWeek(new Date("2027-01-25T04:00:00Z"))).toBe(1);
  });
});

describe("quests", () => {
  it("works out progress from the day's matches", () => {
    const q = questProgress(
      [
        { kind: "ranked", correct: 7, bestStreak: 4, dreamJobCorrect: 2 },
        { kind: "review", correct: 6, bestStreak: 2, dreamJobCorrect: 1 },
      ],
      { inCup: false },
    );
    expect(q.map((x) => x.key)).not.toContain("cup");
    expect(q.every((x) => x.done)).toBe(true);
  });
  it("keeps the day streak", () => {
    expect(nextDayStreak(3, "2027-01-18", "2027-01-19")).toBe(4);
    expect(nextDayStreak(3, "2027-01-16", "2027-01-19")).toBe(1);
    expect(nextDayStreak(3, "2027-01-19", "2027-01-19")).toBe(3);
  });
});
