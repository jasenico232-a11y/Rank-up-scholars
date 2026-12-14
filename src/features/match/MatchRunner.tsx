"use client";

/**
 * Remounts <Match> for "Play again", so every round gets fresh state and a
 * new client_id without a page load.
 */
import { useState } from "react";
import { Match } from "./Match";
import type { MatchMode } from "./questions";

export function MatchRunner({ mode, practice }: { mode: MatchMode; practice: boolean }) {
  const [round, setRound] = useState(0);
  return <Match key={round} mode={mode} practice={practice} onAgain={() => setRound((r) => r + 1)} />;
}
