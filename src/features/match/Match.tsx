"use client";

/**
 * A solo match: 8 questions, four chunky options, a timer bar that turns
 * gold then coral in the last 5 s, a "+points" pop, a streak flame and a
 * "your best" ghost bar. The device previews points with the shared rules;
 * the server's numbers are what the results screen shows.
 */
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Results } from "./Results";
import { loadQuestions, type MatchMode, type PlayQuestion } from "./questions";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { ReadAloud } from "@/components/ReadAloud";
import { useStudent } from "@/features/student/StudentProvider";
import { answerPoints } from "@/lib/rules/scoring";
import { stopSpeaking } from "@/lib/speech";
import { cn } from "@/lib/cn";

const LETTERS = ["A", "B", "C", "D"] as const;
const OPTION_TONES = ["bg-coral text-[#2a0a05]", "bg-gold text-[#2a1c00]", "bg-cyan text-[#04201c]", "bg-violet text-[#170a3a]"] as const;

export type Answer = { question_id: string; picked: number | null; ms: number };
export type MatchKind = "ranked" | "practice" | "review";

type Phase = "loading" | "empty" | "question" | "feedback" | "done";

export function Match({ mode, practice, onAgain }: { mode: MatchMode; practice: boolean; onAgain: () => void }) {
  const { student } = useStudent();
  const kind: MatchKind = mode === "weak" ? "review" : practice ? "practice" : "ranked";
  const [calm, setCalm] = useState(student.settings.calm_default);
  const timerS = kind === "ranked" && !calm ? student.settings.timer : 0;

  const [questions, setQuestions] = useState<PlayQuestion[]>([]);
  const [phase, setPhase] = useState<Phase>("loading");
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [pop, setPop] = useState<{ key: number; pts: number } | null>(null);
  const [left, setLeft] = useState(timerS);
  const shownAt = useRef(0);
  // Made once when the match starts; the server uses client_id to ignore a
  // second submit of the same match (offline retries).
  const [start] = useState(() => ({ clientId: crypto.randomUUID(), playedAt: new Date().toISOString() }));

  useEffect(() => {
    loadQuestions(mode, student.id)
      .then((qs) => {
        setQuestions(qs);
        setPhase(qs.length ? "question" : "empty");
        shownAt.current = performance.now();
      })
      .catch(() => setPhase("empty"));
    return () => stopSpeaking();
  }, [mode, student.id]);

  const q = questions[index];

  const choose = useCallback(
    (optionIdx: number | null) => {
      if (phase !== "question" || !q) return;
      const ms = Math.round(performance.now() - shownAt.current);
      const original = optionIdx === null ? null : q.options[optionIdx].original;
      const correct = original !== null && original === q.answer;
      const nextStreak = correct ? streak + 1 : 0;
      const pts = answerPoints({ correct, timerSeconds: timerS, ms, streak: nextStreak });
      setPicked(optionIdx);
      setAnswers((a) => [...a, { question_id: q.id, picked: original, ms }]);
      setStreak(nextStreak);
      setScore((s) => s + pts);
      if (pts > 0) setPop({ key: Date.now(), pts });
      setPhase("feedback");
    },
    [phase, q, streak, timerS],
  );

  useEffect(() => {
    if (phase !== "question" || timerS === 0) return;
    let raf = 0;
    const tick = () => {
      const remaining = Math.max(0, timerS - (performance.now() - shownAt.current) / 1000);
      setLeft(remaining);
      if (remaining <= 0) choose(null);
      else raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, timerS, choose, index]);

  function next() {
    stopSpeaking();
    if (index + 1 >= questions.length) {
      setPhase("done");
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
    setLeft(timerS);
    setPhase("question");
    shownAt.current = performance.now();
  }

  if (phase === "loading") return <p className="py-20 text-center font-display text-2xl text-mute" role="status">Getting your questions</p>;
  if (phase === "empty") {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <p className="font-display text-3xl">{mode === "weak" ? "No weak spots yet" : "No questions here yet"}</p>
        <p className="mt-2 text-mute">{mode === "weak" ? "Play a few matches first. Topics you miss will show up here." : "Your teacher has not added any yet."}</p>
        <Link href="/play" className="mt-5 inline-block font-extrabold text-cyan underline">Back to the lobby</Link>
      </div>
    );
  }
  if (phase === "done") {
    return (
      <Results
        kind={kind}
        payload={{ client_id: start.clientId, kind, played_at: start.playedAt, timer_s: timerS, answers }}
        previewScore={score}
        onAgain={onAgain}
      />
    );
  }

  const best = student.stats.best[kind] ?? 0;
  const urgent = timerS > 0 && left <= 5;
  const timerColour = !urgent ? "var(--color-cyan)" : left <= 2.5 ? "var(--color-coral)" : "var(--color-gold)";
  const correctIdx = q.options.findIndex((o) => o.original === q.answer);
  const gotIt = picked !== null && picked === correctIdx;

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4 py-4">
      <div className="flex items-center gap-3">
        <Link href="/play" className="grid h-11 w-11 place-items-center rounded-full border-2 border-line" aria-label="Leave match">
          <Icon name="cross" size={20} />
        </Link>
        <div className="flex-1">
          <div className="flex justify-between text-sm font-extrabold text-mute">
            <span>Question {index + 1} of {questions.length}</span>
            <span className="text-ink">{score} pts</span>
          </div>
          <div className="relative mt-1">
            <ProgressBar value={score} max={Math.max(best, score, 1)} colour="var(--color-gold)" label="Your score" />
            {best > 0 && (
              <div className="absolute -top-1 h-4.5 w-1 rounded bg-ink/70" style={{ left: `${Math.min(100, (best / Math.max(best, score, 1)) * 100)}%` }} title="Your best" aria-hidden="true" />
            )}
          </div>
          {best > 0 && <p className="mt-0.5 text-right text-xs text-mute">Your best: {best}</p>}
        </div>
        {streak >= 3 && (
          <span className="flex items-center font-display text-xl text-[#ff8a3c]" aria-label={`${streak} in a row`}>
            <Icon name="flame" className="flame" size={28} />
            {streak}
          </span>
        )}
      </div>

      {timerS > 0 ? (
        <div className="mt-4">
          <ProgressBar value={left} max={timerS} colour={timerColour} label="Time left" thick />
        </div>
      ) : (
        <p className="mt-4 text-sm font-extrabold text-mute">{kind === "ranked" ? "Calm mode: no timer" : "No timer"}</p>
      )}
      {kind === "ranked" && student.settings.timer > 0 && index === 0 && phase === "question" && !calm && (
        <button onClick={() => setCalm(true)} className="mt-2 self-start min-h-11 text-sm font-extrabold text-cyan underline">Turn on calm mode</button>
      )}

      <div className="relative mt-6 flex items-start gap-3">
        <h1 className="flex-1 font-body text-[21px] leading-snug font-extrabold sm:text-2xl">{q.prompt}</h1>
        {student.settings.read && <ReadAloud text={`${q.prompt}. ${q.options.map((o, i) => `${LETTERS[i]}: ${o.text}`).join(". ")}`} />}
        {pop && <span key={pop.key} className="pop-up pointer-events-none absolute -top-2 right-14 font-display text-3xl text-gold">+{pop.pts}</span>}
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {q.options.map((o, i) => {
          const isRight = phase === "feedback" && i === correctIdx;
          const isWrongPick = phase === "feedback" && i === picked && !gotIt;
          return (
            <button
              key={o.original}
              onClick={() => choose(i)}
              disabled={phase !== "question"}
              className={cn(
                "flex min-h-16 items-center gap-3 rounded-btn border-2 border-transparent bg-panel-2 p-3 text-left text-lg font-extrabold shadow-btn transition-[transform,opacity] duration-[120ms] active:translate-y-[3px] active:shadow-btn-down",
                phase === "feedback" && !isRight && !isWrongPick && "opacity-45",
                isRight && "border-cyan bg-cyan/15",
                isWrongPick && "border-bad bg-bad/15",
              )}
            >
              <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-[10px] font-display text-xl", OPTION_TONES[i])}>{LETTERS[i]}</span>
              <span className="flex-1">{o.text}</span>
              {isRight && <Icon name="check" className="text-cyan" />}
              {isWrongPick && <Icon name="cross" className="text-bad" />}
            </button>
          );
        })}
      </div>

      {phase === "feedback" && (
        <div className="rise-in mt-5 rounded-card border border-line bg-panel p-4" role="status">
          <p className={cn("flex items-center gap-2 font-display text-2xl", gotIt ? "text-cyan" : "text-bad")}>
            <Icon name={gotIt ? "check" : "cross"} />
            {gotIt ? "Right!" : picked === null ? "Time is up" : "Not quite"}
          </p>
          {q.explain && (
            <div className="mt-1 flex items-start gap-2">
              <p className="flex-1 text-mute">{q.explain}</p>
              {student.settings.read && <ReadAloud text={q.explain} className="h-9 w-9" />}
            </div>
          )}
          <Button size="lg" block className="mt-4" onClick={next} autoFocus>
            {index + 1 >= questions.length ? "See results" : "Next"}
          </Button>
        </div>
      )}
    </div>
  );
}
