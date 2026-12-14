"use client";

/** The class rules: timer, board, shop, read aloud, calm mode, free play lock. */
import { useState, useTransition } from "react";
import { saveSettings } from "./actions";
import type { ClassSettings } from "@/features/student/schemas";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";

type Opt<T> = { value: T; label: string };

function Segment<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: Opt<T>[]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="font-extrabold">{label}</legend>
      <div className="mt-1 flex flex-wrap gap-1 rounded-btn border border-line bg-bg p-1">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn("min-h-11 flex-1 rounded-[10px] px-3 font-extrabold", value === o.value ? "bg-panel-2 text-gold" : "text-mute hover:text-ink")}
          >
            {o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

const ON_OFF: Opt<string>[] = [{ value: "on", label: "On" }, { value: "off", label: "Off" }];

export function ClassRulesForm({ classId, initial }: { classId: string; initial: ClassSettings }) {
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const set = <K extends keyof ClassSettings>(k: K, v: ClassSettings[K]) => {
    setS((cur) => ({ ...cur, [k]: v }));
    setMsg(null);
  };
  const flag = (k: "shop" | "read" | "calm_default" | "lock_free_play", label: string) => (
    <Segment label={label} value={s[k] ? "on" : "off"} options={ON_OFF} onChange={(v) => set(k, v === "on")} />
  );

  return (
    <Card>
      <h2 className="text-2xl">Class rules</h2>
      <div className="mt-4 grid gap-4 min-[700px]:grid-cols-2">
        <Segment
          label="Answer timer"
          value={s.timer}
          options={[{ value: 0, label: "Off" }, { value: 15, label: "15 s" }, { value: 25, label: "25 s" }, { value: 40, label: "40 s" }]}
          onChange={(v) => set("timer", v)}
        />
        <Segment
          label="Class board"
          value={s.board}
          options={[{ value: "full", label: "Everyone" }, { value: "top", label: "Top 10" }, { value: "private", label: "Private" }]}
          onChange={(v) => set("board", v)}
        />
        {flag("read", "Read aloud button")}
        {flag("calm_default", "Calm mode to start")}
        {flag("shop", "Shop")}
        {flag("lock_free_play", "Lock free play in class time")}
      </div>
      <div className="mt-5 flex items-center gap-4">
        <Button
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await saveSettings({ classId, settings: s });
              setMsg(r.ok ? { ok: true, text: "Saved." } : { ok: false, text: r.error });
            })
          }
        >
          Save rules
        </Button>
        {msg && <p className={msg.ok ? "font-bold text-cyan" : "font-bold text-bad"} role={msg.ok ? "status" : "alert"}>{msg.text}</p>}
      </div>
    </Card>
  );
}
