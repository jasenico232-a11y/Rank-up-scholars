"use client";

/**
 * Login cards with picture PINs, eight to an A4 page. PINs are made on the
 * server when the teacher asks, shown once here for printing, and stored
 * only as hashes. Making a new card stops the old one working.
 */
import { useState, useTransition } from "react";
import { makeCards } from "./actions";
import type { CardRow } from "./schemas";
import { PIN_PICTURES, PinArt, parsePin } from "@/features/pin/pictures";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

type Who = { kind: "missing"; ids: string[] } | { kind: "all" } | { kind: "one"; id: string; nickname: string };

export function CardSheet({ classId, className, joinCode, missing, total, one }: {
  classId: string;
  className: string;
  joinCode: string;
  missing: string[];
  total: number;
  one: { id: string; nickname: string } | null;
}) {
  const [cards, setCards] = useState<CardRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [confirmAll, setConfirmAll] = useState(false);

  const make = (who: Who) =>
    start(async () => {
      const ids = who.kind === "all" ? null : who.kind === "one" ? [who.id] : who.ids;
      const r = await makeCards({ classId, studentIds: ids });
      if (!r.ok) return setError(r.error);
      setError(null);
      setCards(r.data);
    });

  if (!cards) {
    return (
      <Card className="no-print grid max-w-xl gap-4">
        <h1 className="text-3xl">Login cards for {className}</h1>
        <p className="text-mute">Each card has the join code, the nickname and three pictures. Students tap the pictures in order to sign in.</p>
        {one ? (
          <Button size="lg" disabled={pending} onClick={() => make({ kind: "one", ...one })}>Make a new card for {one.nickname}</Button>
        ) : (
          <>
            <Button size="lg" disabled={pending || missing.length === 0} onClick={() => make({ kind: "missing", ids: missing })}>
              {missing.length ? `Make cards for ${missing.length} without one` : "Everyone has a card"}
            </Button>
            {!confirmAll ? (
              <Button tone="ghost" disabled={pending || total === 0} onClick={() => setConfirmAll(true)}>New cards for the whole class</Button>
            ) : (
              <div className="rounded-btn border border-coral/50 bg-coral/10 p-4">
                <p className="font-bold">All {total} old cards will stop working. Students will need their new card to sign in.</p>
                <div className="mt-3 flex gap-2">
                  <Button tone="coral" disabled={pending} onClick={() => make({ kind: "all" })}>Yes, make new cards</Button>
                  <Button tone="ghost" onClick={() => setConfirmAll(false)}>Cancel</Button>
                </div>
              </div>
            )}
          </>
        )}
        {one && <p className="text-sm text-mute">{one.nickname}&apos;s old card will stop working.</p>}
        {error && <p className="font-bold text-bad" role="alert">{error}</p>}
      </Card>
    );
  }

  const site = typeof window === "undefined" ? "" : window.location.host;
  return (
    <div>
      <div className="no-print mb-5 flex flex-wrap items-center gap-3">
        <Button tone="gold" size="lg" onClick={() => window.print()}>Print cards</Button>
        <p className="text-mute">These PINs are shown once. Print now, or make new cards later.</p>
      </div>
      <div className="card-sheet grid gap-4 min-[700px]:grid-cols-2">
        {cards.map((c, i) => (
          <div key={c.student_id} className={i % 8 === 7 ? "print-page-break" : undefined}>
            <LoginCard card={c} className={className} joinCode={joinCode} site={site} />
          </div>
        ))}
      </div>
    </div>
  );
}

function LoginCard({ card, className, joinCode, site }: { card: CardRow; className: string; joinCode: string; site: string }) {
  const pin = parsePin(card.pin);
  return (
    <div className="login-card flex flex-col justify-between rounded-card border-2 border-dashed border-line bg-panel p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="muted text-sm text-mute">{className}</p>
          <p className="font-display text-3xl leading-tight">{card.nickname}</p>
        </div>
        <div className="text-right">
          <p className="muted text-xs font-extrabold uppercase">Code</p>
          <p className="font-display text-2xl tracking-[.15em]">{joinCode}</p>
        </div>
      </div>
      <ol className="flex justify-center gap-3" aria-label="Picture PIN">
        {pin.map((n, i) => (
          <li key={i} className="flex flex-col items-center">
            <span className="muted text-xs font-extrabold">{i + 1}</span>
            <PinArt index={n} size={52} />
            <span className="text-sm font-extrabold">{PIN_PICTURES[n]?.name}</span>
          </li>
        ))}
      </ol>
      <p className="muted text-center text-xs text-mute">Go to {site || "the game"}/join. Keep this card safe and do not share it.</p>
    </div>
  );
}
