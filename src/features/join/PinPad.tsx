"use client";

/**
 * Picture PIN pad: nine big pictures, three slots. Sends after the third
 * tap. A wrong PIN shakes and says "Try again"; a locked student is told
 * to ask their teacher.
 */
import { useState } from "react";
import { PIN_PICTURES, PinArt } from "@/features/pin/pictures";
import { cn } from "@/lib/cn";

type Outcome = "ok" | "wrong" | "locked" | "error";

const MESSAGES: Record<Exclude<Outcome, "ok">, string> = {
  wrong: "Try again",
  locked: "Too many tries. Ask your teacher.",
  error: "Something went wrong. Try again.",
};

export function PinPad({ onSubmit }: { onSubmit: (pin: number[]) => Promise<Outcome> }) {
  const [picked, setPicked] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Exclude<Outcome, "ok"> | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  async function tap(i: number) {
    if (busy || result === "locked") return;
    const next = [...picked, i];
    setResult(null);
    setPicked(next);
    if (next.length < 3) return;
    setBusy(true);
    const out = await onSubmit(next);
    setBusy(false);
    if (out !== "ok") {
      setResult(out);
      setShakeKey((k) => k + 1);
      setPicked([]);
    }
  }

  return (
    <div className="mt-5 w-full max-w-sm">
      <div key={shakeKey} className={cn("flex justify-center gap-3", shakeKey > 0 && "shake")} aria-live="polite">
        {[0, 1, 2].map((slot) => (
          <div
            key={slot}
            className={cn(
              "grid h-20 w-20 place-items-center rounded-card border-2 bg-panel",
              picked[slot] !== undefined ? "border-cyan" : "border-dashed border-line",
            )}
          >
            {picked[slot] !== undefined ? (
              <>
                <PinArt index={picked[slot]} size={52} />
                <span className="sr-only">{PIN_PICTURES[picked[slot]].name}</span>
              </>
            ) : (
              <span className="font-display text-2xl text-line">{slot + 1}</span>
            )}
          </div>
        ))}
      </div>
      <p role="alert" className={cn("mt-3 min-h-7 text-center font-display text-xl", result === "locked" ? "text-gold" : "text-bad")}>
        {result ? MESSAGES[result] : busy ? <span className="text-mute">Checking</span> : null}
      </p>
      <div className="mt-2 grid grid-cols-3 gap-3">
        {PIN_PICTURES.map((p, i) => (
          <button
            key={p.name}
            type="button"
            onClick={() => void tap(i)}
            disabled={busy || result === "locked"}
            className="flex aspect-square flex-col items-center justify-center rounded-card border-2 border-line bg-panel-2 shadow-btn transition-transform duration-[120ms] active:translate-y-[3px] active:shadow-btn-down disabled:opacity-50"
          >
            <PinArt index={i} size={54} />
            <span className="text-sm font-extrabold text-mute">{p.name}</span>
          </button>
        ))}
      </div>
      {picked.length > 0 && !busy && (
        <button type="button" onClick={() => setPicked([])} className="mx-auto mt-4 block min-h-11 px-4 font-extrabold text-mute underline">
          Start again
        </button>
      )}
    </div>
  );
}
