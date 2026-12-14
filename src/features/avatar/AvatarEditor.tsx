"use client";

/**
 * The style picker used on Create player and in the Locker. Everything
 * except clothes is free; clothes, headgear, extras and kicks come from the
 * student's inventory. Saving goes through update_my_profile(), which
 * refuses anything not owned.
 */
import { useState } from "react";
import { Avatar } from "./Avatar";
import { EARS, EYES, FACES, HAIR_COLOURS, HAIRS, MOUTHS, PANTS, SKINS, resolveConfig, type AvatarConfig } from "./catalogue";
import { ITEMS, type ItemCategory } from "./items";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

type Tab = "skin" | "hair" | "face" | "top" | "pants" | "head" | "extra" | "shoe";
const TABS: { id: Tab; label: string }[] = [
  { id: "skin", label: "Skin" },
  { id: "hair", label: "Hair" },
  { id: "face", label: "Face" },
  { id: "top", label: "Top" },
  { id: "pants", label: "Pants" },
  { id: "head", label: "Head" },
  { id: "extra", label: "Extra" },
  { id: "shoe", label: "Kicks" },
];

const optionClass = (on: boolean) =>
  cn("flex min-h-11 flex-col items-center justify-center gap-1 rounded-btn border-2 p-2 text-sm font-extrabold", on ? "border-gold bg-gold/10 text-gold" : "border-line bg-panel-2 text-mute hover:border-mute");

type Props = { initial: unknown; owned: Set<string>; saveLabel: string; onSave: (cfg: AvatarConfig) => Promise<string | null> };

export function AvatarEditor({ initial, owned, saveLabel, onSave }: Props) {
  const [cfg, setCfg] = useState<AvatarConfig>(() => resolveConfig(initial));
  const [tab, setTab] = useState<Tab>("skin");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof AvatarConfig>(k: K, v: AvatarConfig[K]) => setCfg((c) => ({ ...c, [k]: v }));

  const itemsFor = (cat: ItemCategory) =>
    ITEMS.filter((i) => i.cat === cat && (i.v === "none" || owned.has(i.id) || (cat === "top" && cfg.top === i.v)));

  async function save() {
    setBusy(true);
    setError(null);
    const err = await onSave(cfg);
    setBusy(false);
    if (err) setError(err);
  }

  return (
    <div className="grid gap-5 min-[820px]:grid-cols-[minmax(0,320px)_1fr]">
      <div className="relative flex flex-col items-center rounded-card border border-line bg-[radial-gradient(60%_50%_at_50%_70%,#1f5160,transparent)] pt-4">
        <div className="absolute bottom-6 h-8 w-48 rounded-[50%] bg-cyan/15 blur-md" aria-hidden="true" />
        <Avatar config={cfg} idle className="relative h-[330px] w-[165px]" label="Your player" />
      </div>

      <div>
        <div role="tablist" aria-label="Style" className="flex gap-2 overflow-x-auto pb-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn("min-h-11 shrink-0 rounded-full px-4 font-extrabold", tab === t.id ? "bg-cyan text-[#04201c]" : "bg-panel-2 text-mute")}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="mt-3 rounded-card border border-line bg-panel p-4">
          {tab === "skin" && (
            <div className="grid grid-cols-4 gap-3">
              {SKINS.map((s) => (
                <button key={s} onClick={() => set("skin", s)} aria-label={`Skin tone ${SKINS.indexOf(s) + 1}`} aria-pressed={cfg.skin === s} className={optionClass(cfg.skin === s)}>
                  <span className="h-10 w-10 rounded-full ring-2 ring-black/20" style={{ background: s }} />
                </button>
              ))}
            </div>
          )}
          {tab === "hair" && (
            <>
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
                {(Object.keys(HAIRS) as (keyof typeof HAIRS)[]).map((h) => (
                  <button key={h} onClick={() => set("hair", h)} aria-pressed={cfg.hair === h} className={optionClass(cfg.hair === h)}>
                    <Avatar config={{ ...cfg, hair: h, head: "none" }} crop="head" className="h-14 w-14" />
                    {HAIRS[h]}
                  </button>
                ))}
              </div>
              <p className="mt-4 mb-2 font-extrabold">Colour</p>
              <div className="grid grid-cols-8 gap-2">
                {HAIR_COLOURS.map((c, i) => (
                  <button key={c} onClick={() => set("hairColour", c)} aria-label={`Hair colour ${i + 1}`} aria-pressed={cfg.hairColour === c} className={optionClass(cfg.hairColour === c)}>
                    <span className="h-7 w-7 rounded-full" style={{ background: c }} />
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === "face" && (
            <div className="space-y-4">
              {([["eyes", EYES], ["mouth", MOUTHS], ["face", FACES], ["ear", EARS]] as const).map(([key, table]) => (
                <div key={key}>
                  <p className="mb-2 font-extrabold capitalize">{key === "ear" ? "Earrings" : key === "face" ? "Marks" : key}</p>
                  <div className="grid grid-cols-4 gap-2">
                    {Object.entries(table).map(([v, label]) => (
                      <button key={v} onClick={() => set(key, v as never)} aria-pressed={cfg[key] === v} className={optionClass(cfg[key] === v)}>
                        <Avatar config={{ ...cfg, [key]: v }} crop="face" className="h-10 w-12" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
          {tab === "pants" && (
            <div className="grid grid-cols-5 gap-3">
              {(Object.keys(PANTS) as (keyof typeof PANTS)[]).map((p) => (
                <button key={p} onClick={() => set("pants", p)} aria-pressed={cfg.pants === p} className={optionClass(cfg.pants === p)}>
                  <span className="h-8 w-8 rounded-md" style={{ background: PANTS[p] }} />
                  <span className="capitalize">{p}</span>
                </button>
              ))}
            </div>
          )}
          {(tab === "top" || tab === "head" || tab === "extra" || tab === "shoe") && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {itemsFor(tab).map((i) => (
                <button key={i.id} onClick={() => set(tab, i.v as never)} aria-pressed={cfg[tab] === i.v} className={optionClass(cfg[tab] === i.v)}>
                  <Avatar config={{ ...cfg, [tab]: i.v }} crop={tab === "head" ? "head" : "full"} className={tab === "head" ? "h-14 w-14" : "h-20 w-10"} />
                  {i.n}
                </button>
              ))}
            </div>
          )}
        </div>
        {error && <p role="alert" className="mt-3 font-bold text-bad">{error}</p>}
        <Button size="lg" block className="mt-4" onClick={() => void save()} disabled={busy}>
          {busy ? "Saving" : saveLabel}
        </Button>
      </div>
    </div>
  );
}
