"use client";

/**
 * Lobby: the player on stage with their rank, the match modes, today's
 * quests and the dream job card.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import cosmetics from "../../../content/cosmetics.json";
import { PlayerStage } from "./PlayerStage";
import { Avatar } from "@/features/avatar/Avatar";
import { LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Pill } from "@/components/ui/Pill";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { RankShield } from "@/components/ui/RankShield";
import { useStudent } from "@/features/student/StudentProvider";
import { fetchCareers, fetchTodayMatches } from "@/features/student/queries";
import type { Career } from "@/features/student/schemas";
import { ALL_QUESTS_BONUS, QUEST_COINS, questProgress, type QuestProgress } from "@/lib/rules/quests";
import { daysLeftInWeek, rankOf } from "@/lib/rules/ranks";
import { levelForXp, xpForLevel } from "@/lib/rules/scoring";

const MODES = cosmetics.modes as { id: "reading" | "maths" | "career"; n: string; s: string; c: string }[];

export function Lobby() {
  const { student } = useStudent();
  const [careers, setCareers] = useState<Career[]>([]);
  const [quests, setQuests] = useState<QuestProgress[] | null>(null);

  useEffect(() => {
    fetchCareers().then(setCareers).catch(() => setCareers([]));
    fetchTodayMatches(student.id, student.dreamJob)
      .then((m) => setQuests(questProgress(m, { inCup: false })))
      .catch(() => setQuests([]));
  }, [student.id, student.dreamJob]);

  const rank = rankOf(student.stats.rp);
  const level = levelForXp(student.stats.xp);
  const lvlFrom = xpForLevel(level);
  const lvlTo = xpForLevel(level + 1);
  const dream = careers.find((c) => c.id === student.dreamJob);
  const doneCount = quests?.filter((q) => q.done).length ?? 0;

  return (
    <div className="grid gap-5 min-[820px]:grid-cols-[340px_1fr]">
      <Card className="relative overflow-hidden p-0">
        <div className="bg-[radial-gradient(90%_70%_at_50%_100%,#1d4e5c,transparent)] px-5 pt-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-display text-3xl leading-tight">{student.nickname}</p>
              <p className="text-violet font-extrabold">{student.title ?? student.className}</p>
            </div>
            <div className="flex flex-col items-center">
              <RankShield rp={student.stats.rp} size={58} />
              <span className="mt-1 font-display text-sm" style={{ color: rank.colour }}>{rank.label}</span>
            </div>
          </div>
          <PlayerStage config={student.avatar} className="mt-2" label={`${student.nickname}'s player`} />
        </div>
        <div className="space-y-3 p-5">
          <div>
            <div className="mb-1 flex justify-between text-sm font-extrabold">
              <span>{student.stats.rp} RP</span>
              <span className="text-mute">{rank.division ? `${100 - rank.progress} to next` : "Top tier"}</span>
            </div>
            <ProgressBar value={rank.progress} colour={rank.colour} label="Rank progress" />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-sm font-extrabold">
              <span>Level {level}</span>
              <span className="text-mute">{student.stats.xp - lvlFrom} / {lvlTo - lvlFrom} XP</span>
            </div>
            <ProgressBar value={student.stats.xp - lvlFrom} max={lvlTo - lvlFrom} label="Level progress" />
          </div>
          <div className="flex flex-wrap gap-2">
            <Pill tone="gold"><Icon name="coin" size={18} /> {student.stats.coins}</Pill>
            <Pill tone="coral"><Icon name="flame" size={18} /> {student.stats.day_streak} day streak</Pill>
            <Pill tone="cyan">{student.stats.week_rp} RP this week</Pill>
          </div>
        </div>
      </Card>

      <div className="space-y-5">
        <section aria-labelledby="modes">
          <div className="flex items-baseline justify-between">
            <h1 id="modes" className="text-3xl">Pick a match</h1>
            <span className="text-sm text-mute">League resets in {daysLeftInWeek(new Date())} days</span>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {MODES.map((m) => (
              <div key={m.id} className="flex flex-col rounded-card border-2 bg-panel p-4" style={{ borderColor: `${m.c}66` }}>
                <p className="font-display text-2xl" style={{ color: m.c }}>{m.n}</p>
                <p className="mb-4 text-mute">{m.s}</p>
                <LinkButton href={`/match?mode=${m.id}`} tone={m.id === "reading" ? "cyan" : m.id === "maths" ? "gold" : "coral"} block className="mt-auto">
                  Ranked
                </LinkButton>
                <Link href={`/match?mode=${m.id}&type=practice`} className="mt-2 grid min-h-11 place-items-center font-extrabold text-mute hover:text-ink">
                  Practice
                </Link>
              </div>
            ))}
          </div>
        </section>

        <Card>
          <div className="flex items-center justify-between">
            <h2 className="text-2xl">Daily quests</h2>
            <Pill tone={doneCount === quests?.length && doneCount > 0 ? "cyan" : "mute"}>{doneCount} / {quests?.length ?? 5}</Pill>
          </div>
          <ul className="mt-3 space-y-3">
            {(quests ?? []).map((q) => (
              <li key={q.key} className="flex items-center gap-3">
                <span className={q.done ? "text-cyan" : "text-line"}><Icon name="check" size={22} /></span>
                <div className="flex-1">
                  <div className="flex justify-between gap-2 font-bold">
                    <span className={q.done ? "text-mute line-through" : ""}>{q.name}</span>
                    <span className="shrink-0 text-gold">+{QUEST_COINS}</span>
                  </div>
                  <ProgressBar value={q.value} max={q.goal} label={q.name} className="mt-1" />
                </div>
              </li>
            ))}
            {quests === null && <li className="text-mute">Loading quests</li>}
          </ul>
          <p className="mt-3 text-sm text-mute">Finish all of them for a {ALL_QUESTS_BONUS} coin bonus.</p>
        </Card>

        <Card className="flex items-center gap-4" style={dream ? { borderColor: `${dream.colour}88` } : undefined}>
          {dream ? (
            <>
              <Avatar config={{ ...(student.avatar as object), ...dream.data.level1_gear }} className="h-32 w-16 shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-extrabold text-gold">Dream job</p>
                <p className="font-display text-2xl" style={{ color: dream.colour }}>{dream.name}</p>
                <p className="text-mute">{dream.data.summary}</p>
                <Link href={`/careers/${dream.id}`} className="mt-2 inline-block min-h-11 py-2 font-extrabold text-cyan underline">
                  Open the guide
                </Link>
              </div>
            </>
          ) : (
            <div>
              <p className="font-display text-2xl text-gold">What job do you want?</p>
              <p className="text-mute">Pick a dream job and see the subjects that lead there.</p>
              <LinkButton href="/careers" tone="gold" className="mt-3">Pick a dream job</LinkButton>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
