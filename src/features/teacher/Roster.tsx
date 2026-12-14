"use client";

/**
 * The roster. Real names show only here (teachers of the class), never to
 * students. Consent is tracked per student for the pilot; archived students
 * drop off the board and cannot sign in, but their results are kept.
 */
import Link from "next/link";
import { useState, useTransition } from "react";
import { changeStudent } from "./actions";
import type { RosterRow } from "./schemas";
import { Card } from "@/components/ui/Card";
import { Pill } from "@/components/ui/Pill";
import { cn } from "@/lib/cn";

const CONSENT = { pending: "Waiting", given: "Given", withdrawn: "Withdrawn" } as const;

export function Roster({ classId, rows, realNames }: { classId: string; rows: RosterRow[]; realNames: Record<string, string> }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [showArchived, setShowArchived] = useState(false);
  const archivedCount = rows.filter((r) => r.archived).length;
  const shown = rows.filter((r) => showArchived || !r.archived);

  const run = (input: unknown) =>
    start(async () => {
      const r = await changeStudent(input);
      setError(r.ok ? null : r.error);
    });

  if (rows.length === 0) {
    return (
      <Card>
        <h2 className="text-2xl">Roster</h2>
        <p className="mt-2 text-mute">No students yet. Add them above, then print their login cards.</p>
      </Card>
    );
  }

  return (
    <Card className="p-0">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-3">
        <h2 className="text-2xl">Roster</h2>
        {archivedCount > 0 && (
          <button className="min-h-11 font-extrabold text-cyan underline" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? "Hide archived" : `Show archived (${archivedCount})`}
          </button>
        )}
      </div>
      {error && <p className="px-5 pb-3 font-bold text-bad" role="alert">{error}</p>}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left">
          <thead className="border-y border-line text-sm text-mute">
            <tr>
              <th className="px-5 py-2 font-extrabold">Student</th>
              <th className="px-3 py-2 font-extrabold">Login card</th>
              <th className="px-3 py-2 font-extrabold">Consent</th>
              <th className="px-3 py-2 text-right font-extrabold">RP (week)</th>
              <th className="px-3 py-2 font-extrabold">Last played</th>
              <th className="px-5 py-2"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody aria-busy={pending}>
            {shown.map((r) => (
              <tr key={r.id} className={cn("border-b border-line/60 last:border-0", r.archived && "opacity-60")}>
                <td className="px-5 py-3">
                  <p className="font-extrabold">{r.nickname}</p>
                  {realNames[r.id] && <p className="text-sm text-mute">{realNames[r.id]}</p>}
                </td>
                <td className="px-3 py-3">
                  {r.locked ? <Pill tone="coral">Locked out</Pill> : r.has_card ? <Pill tone="cyan">Has card</Pill> : <Pill>No card yet</Pill>}
                </td>
                <td className="px-3 py-3">
                  <select
                    aria-label={`Consent for ${r.nickname}`}
                    className="min-h-11 rounded-btn border-2 border-line bg-bg px-2 font-bold"
                    value={r.consent_status}
                    disabled={pending}
                    onChange={(e) => run({ classId, studentId: r.id, change: { kind: "consent", value: e.target.value } })}
                  >
                    {Object.entries(CONSENT).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </td>
                <td className="px-3 py-3 text-right font-display text-lg">
                  {r.rp} <span className="text-sm text-mute">({r.week_rp})</span>
                </td>
                <td className="px-3 py-3 text-sm text-mute">{r.last_played ?? "Not yet"}</td>
                <td className="px-5 py-3">
                  <div className="flex justify-end gap-2">
                    {!r.archived && (
                      <Link href={`/teacher/classes/${classId}/cards?student=${r.id}`} className="grid min-h-11 place-items-center rounded-btn px-3 font-extrabold text-cyan hover:bg-panel-2">
                        {r.has_card ? "New card" : "Make card"}
                      </Link>
                    )}
                    <button
                      className="min-h-11 rounded-btn px-3 font-extrabold text-mute hover:bg-panel-2 hover:text-ink"
                      disabled={pending}
                      onClick={() => run({ classId, studentId: r.id, change: { kind: "archive", value: !r.archived } })}
                    >
                      {r.archived ? "Restore" : "Archive"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
