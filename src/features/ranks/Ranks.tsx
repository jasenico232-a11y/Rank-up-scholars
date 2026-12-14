"use client";

/**
 * The class board. "This week" sorts by week_rp, "All time" by rp. The
 * database decides who is visible (class_board view); this screen applies
 * the teacher's board mode on top: Top 10 shows ten plus your own spot,
 * Private shows only you.
 */
import { useEffect, useMemo, useState } from "react";
import { Avatar } from "@/features/avatar/Avatar";
import { fetchBoard } from "@/features/student/queries";
import type { BoardRow } from "@/features/student/schemas";
import { useStudent } from "@/features/student/StudentProvider";
import { LoadingStage } from "@/components/LoadingStage";
import { Pill } from "@/components/ui/Pill";
import { RankShield } from "@/components/ui/RankShield";
import { daysLeftInWeek } from "@/lib/rules/ranks";
import { cn } from "@/lib/cn";

type Tab = "week" | "all";
type Placed = BoardRow & { place: number; points: number };

const PODIUM = [
  { at: 1, lift: "h-20", ring: "ring-[#c9d3dc]", label: "2nd" },
  { at: 0, lift: "h-28", ring: "ring-gold", label: "1st" },
  { at: 2, lift: "h-14", ring: "ring-[#d08a4e]", label: "3rd" },
] as const;

export function Ranks() {
  const { student } = useStudent();
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("week");
  const mode = student.settings.board;

  useEffect(() => {
    fetchBoard().then(setRows, () => setFailed(true));
  }, []);

  const placed = useMemo<Placed[]>(() => {
    if (!rows) return [];
    const key = tab === "week" ? "week_rp" : "rp";
    return rows
      .slice()
      .sort((a, b) => b[key] - a[key] || a.nickname.localeCompare(b.nickname))
      .map((r, i) => ({ ...r, place: i + 1, points: r[key] }));
  }, [rows, tab]);

  if (failed) return <p className="py-10 text-center text-mute">We could not load the board. Check your data and try again.</p>;
  if (!rows) return <LoadingStage />;

  const me = placed.find((r) => r.id === student.id);
  const shown = mode === "private" ? placed.filter((r) => r.id === student.id) : mode === "top" ? placed.slice(0, 10) : placed;
  const meHidden = me && !shown.some((r) => r.id === me.id);
  const podium = mode === "private" || shown.length < 3 ? [] : shown.slice(0, 3);
  const list = podium.length ? shown.slice(3) : shown;
  const days = daysLeftInWeek(new Date());

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-4xl">{student.className} board</h1>
        {tab === "week" && <Pill tone="cyan">{days === 1 ? "Last day this week" : `${days} days left this week`}</Pill>}
      </div>

      <div role="tablist" aria-label="Board" className="mt-4 grid grid-cols-2 gap-1 rounded-btn border border-line bg-panel p-1">
        {(["week", "all"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={cn("min-h-11 rounded-[10px] font-display text-lg", tab === t ? "bg-panel-2 text-gold" : "text-mute hover:text-ink")}
          >
            {t === "week" ? "This week" : "All time"}
          </button>
        ))}
      </div>

      {mode === "private" && <p className="mt-4 text-mute">Your teacher keeps this board private, so only you can see your spot.</p>}

      {podium.length === 3 && (
        <ol className="mt-6 grid grid-cols-3 items-end gap-2" aria-label="Top three">
          {PODIUM.map((p) => {
            const r = podium[p.at];
            return (
              <li key={r.id} className="flex flex-col items-center text-center">
                <div className={cn("relative h-20 w-20 overflow-hidden rounded-full bg-panel-2 ring-4", p.ring, r.id === student.id && "outline-2 outline-offset-4 outline-cyan")}>
                  <Avatar config={r.avatar} crop="head" className="h-full w-full" />
                </div>
                <p className="mt-2 w-full truncate font-extrabold">{r.nickname}</p>
                <p className="font-display text-xl text-gold">{r.points}</p>
                <div className={cn("mt-1 flex w-full items-start justify-center rounded-t-[14px] border border-b-0 border-line bg-panel pt-2 font-display text-2xl text-mute", p.lift)}>
                  {p.label}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <ol className={cn("grid gap-2", podium.length ? "mt-0" : "mt-5")} aria-label="Board">
        {list.map((r) => <BoardLine key={r.id} row={r} me={r.id === student.id} />)}
      </ol>

      {meHidden && me && (
        <>
          <p className="mt-3 text-center text-mute" aria-hidden="true">...</p>
          <ol className="mt-2" aria-label="Your spot">
            <BoardLine row={me} me />
          </ol>
        </>
      )}

      {placed.length <= 1 && mode !== "private" && <p className="mt-6 text-center text-mute">Your classmates will show up here once they join and play.</p>}
    </div>
  );
}

function BoardLine({ row, me }: { row: Placed; me: boolean }) {
  return (
    <li
      className={cn("flex items-center gap-3 rounded-card border bg-panel px-3 py-2", me ? "border-gold ring-2 ring-gold/40" : "border-line")}
      aria-current={me ? "true" : undefined}
    >
      <span className="w-8 text-center font-display text-xl text-mute">{row.place}</span>
      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-panel-2">
        <Avatar config={row.avatar} crop="head" className="h-full w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-extrabold">
          {row.nickname}
          {me && <span className="ml-2 text-sm text-gold">You</span>}
        </p>
        {row.title && <p className="truncate text-sm text-mute">{row.title}</p>}
      </div>
      <RankShield rp={row.rp} size={30} />
      <span className="w-14 text-right font-display text-xl text-gold">{row.points}</span>
    </li>
  );
}
