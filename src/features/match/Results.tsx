"use client";

/**
 * Results: sends the match to submit_match() and shows the server's
 * numbers. Rewards count up (RP gold, XP cyan, coins white), the rank bar
 * fills, and a rank-up flips the shield. Retrying after a network error
 * reuses the same client_id, so a match is never counted twice.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import type { Answer, MatchKind } from "./Match";
import { PlayerStage } from "@/features/lobby/PlayerStage";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { CountUp } from "@/components/CountUp";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { RankShield } from "@/components/ui/RankShield";
import { MatchResult } from "@/features/student/schemas";
import { useStudent } from "@/features/student/StudentProvider";
import { getBrowserClient } from "@/lib/supabase/browser";
import { rankOf } from "@/lib/rules/ranks";

type Payload = { client_id: string; kind: MatchKind; played_at: string; timer_s: number; answers: Answer[] };
type State = { status: "sending" } | { status: "error" } | { status: "done"; result: MatchResult; rpBefore: number };

export function Results({ kind, payload, previewScore, onAgain }: { kind: MatchKind; payload: Payload; previewScore: number; onAgain: () => void }) {
  const { student, refresh } = useStudent();
  const [state, setState] = useState<State>({ status: "sending" });
  // Frozen on first render: refresh() re-renders the parent with a new
  // payload object, and that must not submit the match again.
  const [frozen] = useState(() => ({ payload, rpBefore: student.stats.rp }));
  const refreshRef = useRef(refresh);
  const started = useRef(false);

  const send = useCallback(async () => {
    setState({ status: "sending" });
    const sb = getBrowserClient();
    if (!sb) return setState({ status: "error" });
    const { data, error } = await sb.rpc("submit_match", { p: frozen.payload });
    const parsed = MatchResult.safeParse(data);
    if (error || !parsed.success) return setState({ status: "error" });
    setState({ status: "done", result: parsed.data, rpBefore: frozen.rpBefore });
    void refreshRef.current();
  }, [frozen]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    // Submitting once on arrival is the job of this screen.
    void send();
  }, [send]);

  if (state.status === "sending") {
    return (
      <div className="grid min-h-dvh place-items-center" role="status">
        <div className="text-center">
          <p className="font-display text-5xl text-gold">{previewScore}</p>
          <p className="mt-2 text-mute">Saving your match</p>
        </div>
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <div className="mx-auto grid min-h-dvh max-w-md place-items-center px-4">
        <Card className="text-center">
          <p className="font-display text-3xl">Could not save yet</p>
          <p className="mt-2 text-mute">Check your data, then try again. Your answers are kept.</p>
          <Button className="mt-4" onClick={() => void send()}>Try again</Button>
        </Card>
      </div>
    );
  }

  const r = state.result;
  const before = rankOf(state.rpBefore);
  const after = rankOf(state.rpBefore + r.rp);
  const rankedUp = r.rp > 0 && after.label !== before.label;
  const total = r.total ?? payload.answers.length;
  const great = total > 0 && r.correct / total >= 0.75;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="grid items-center gap-5 min-[700px]:grid-cols-[260px_1fr]">
        <PlayerStage config={student.avatar} pose={great || rankedUp ? "celebrate" : "stand"} label="Your player" />
        <div>
          <p className="font-display text-xl text-mute">{great ? "Great match!" : "Match done"}</p>
          <p className="font-display text-7xl leading-none">
            <CountUp value={r.score} />
          </p>
          <p className="mt-1 text-lg font-extrabold">
            {r.correct} of {total} right{r.personal_best ? <span className="ml-2 text-gold">New best!</span> : null}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <Reward label="RP" value={r.rp} colour="text-gold" delay={300} note={kind === "ranked" ? undefined : "Practice"} />
            <Reward label="XP" value={r.xp} colour="text-cyan" delay={450} />
            <Reward label="Coins" value={r.coins} colour="text-ink" delay={600} />
          </div>
        </div>
      </div>

      <Card className="relative mt-6 flex items-center gap-4 overflow-hidden">
        <div className="relative">
          {rankedUp && <div className="burst absolute inset-0 rounded-full bg-gold/50" aria-hidden="true" />}
          <div key={after.label} className={rankedUp ? "shield-flip" : undefined}>
            <RankShield rp={state.rpBefore + r.rp} size={70} />
          </div>
        </div>
        <div className="flex-1">
          <p className="font-display text-2xl" style={{ color: after.colour }}>
            {rankedUp ? `Rank up! ${after.label}` : after.label}
          </p>
          <ProgressBar value={after.progress} colour={after.colour} label="Rank progress" className="mt-2" thick />
          <p className="mt-1 text-sm text-mute">{state.rpBefore + r.rp} RP{r.rp === 0 && kind === "ranked" ? ". You hit today's ranked limit, so this one gave XP and coins only." : ""}</p>
        </div>
      </Card>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <Button size="lg" block onClick={onAgain}>Play again</Button>
        <LinkButton href="/play" tone="panel" size="lg" block>Lobby</LinkButton>
      </div>
    </div>
  );
}

function Reward({ label, value, colour, delay, note }: { label: string; value: number; colour: string; delay: number; note?: string }) {
  return (
    <div className="rounded-card border border-line bg-panel p-3 text-center">
      <p className={`font-display text-3xl ${colour}`}>+<CountUp value={value} delay={delay} /></p>
      <p className="text-sm font-extrabold text-mute">{note ?? label}</p>
    </div>
  );
}
