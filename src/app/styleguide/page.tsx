import type { Metadata } from "next";
import content from "../../../content/careers.json";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Pill } from "@/components/ui/Pill";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { RankShield } from "@/components/ui/RankShield";
import { PIN_PICTURES, PinArt } from "@/features/pin/pictures";
import { AllItems, CareerOutfits, Poses, type CareerLook } from "@/features/styleguide/Outfits";
import { TIERS } from "@/lib/rules/ranks";

export const metadata: Metadata = { title: "Style guide" };

const CAREERS: CareerLook[] = content.careers.map((c) => ({ id: c.id, name: c.name, colour: c.colour, gear: c.level1_gear as Record<string, string> }));
const ICONS: IconName[] = ["play", "ranks", "cup", "careers", "locker", "speaker", "check", "cross", "coin", "flame", "back", "lock"];
const COLOURS = ["bg", "panel", "panel-2", "line", "ink", "mute", "gold", "coral", "cyan", "violet", "bad"] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4">
      <h2 className="text-3xl">{title}</h2>
      {children}
    </section>
  );
}

export default function StyleguidePage() {
  return (
    <main className="mx-auto grid max-w-5xl gap-12 px-4 py-10">
      <header>
        <p className="font-display text-xl text-mute">RankUp Academy</p>
        <h1 className="text-5xl">Style guide</h1>
      </header>

      <Section title="Colours">
        <ul className="grid grid-cols-3 gap-2 min-[640px]:grid-cols-6">
          {COLOURS.map((c) => (
            <li key={c} className="overflow-hidden rounded-btn border border-line">
              <div className="h-14" style={{ background: `var(--color-${c})` }} />
              <p className="bg-panel px-2 py-1 text-sm font-extrabold">{c}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Type">
        <p className="font-display text-5xl">Lilita One for big moments</p>
        <p className="text-lg">Nunito for reading. Short sentences in plain words, so every student can follow.</p>
      </Section>

      <Section title="Buttons">
        <div className="flex flex-wrap gap-3">
          <Button size="lg">Play</Button>
          <Button tone="cyan">Practice</Button>
          <Button tone="gold">Rank up</Button>
          <Button tone="panel">Lobby</Button>
          <Button tone="ghost">Back</Button>
          <Button disabled>Not yet</Button>
        </div>
      </Section>

      <Section title="Cards, pills and bars">
        <div className="grid gap-4 min-[700px]:grid-cols-2">
          <Card>
            <p className="font-display text-2xl">A card</p>
            <p className="mt-1 text-mute">Panels sit on the dark sea blue.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Pill tone="gold"><Icon name="coin" size={16} /> 240</Pill>
              <Pill tone="coral"><Icon name="flame" size={16} /> 3 days</Pill>
              <Pill tone="cyan">Week 2</Pill>
              <Pill tone="violet">Level 4</Pill>
              <Pill>Waiting</Pill>
            </div>
          </Card>
          <Card className="grid content-start gap-3">
            <ProgressBar value={72} label="Example bar" />
            <ProgressBar value={40} colour="var(--color-gold)" label="Example gold bar" thick />
            <ProgressBar value={15} colour="var(--color-coral)" label="Example coral bar" />
          </Card>
        </div>
      </Section>

      <Section title="Rank shields">
        <ul className="flex flex-wrap items-end gap-5">
          {TIERS.map((t, i) => (
            <li key={t.name} className="flex flex-col items-center gap-1">
              <RankShield rp={i * 300 + (i === 5 ? 0 : 150)} />
              <RankShield rp={i * 300 + (i === 5 ? 0 : 150)} size={30} />
              <span className="text-sm font-extrabold text-mute">{t.name}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Icons">
        <ul className="flex flex-wrap gap-4">
          {ICONS.map((n) => (
            <li key={n} className="flex flex-col items-center gap-1 text-mute">
              <Icon name={n} size={28} />
              <span className="text-xs font-extrabold">{n}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="PIN pictures">
        <ul className="flex flex-wrap gap-3">
          {PIN_PICTURES.map((p, i) => (
            <li key={p.name} className="flex flex-col items-center rounded-btn border border-line bg-panel p-2">
              <PinArt index={i} size={56} />
              <span className="text-sm font-extrabold">{p.name}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Career outfits">
        <CareerOutfits careers={CAREERS} />
      </Section>

      <Section title="Poses">
        <Poses />
      </Section>

      <Section title="Every item">
        <AllItems />
      </Section>
    </main>
  );
}
