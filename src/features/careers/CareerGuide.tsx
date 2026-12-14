"use client";

/**
 * One career: a day in the job, a 3 question fit check (kept on the device,
 * never saved), and the 7-step path from the skills used today to a first
 * job. Ladder missions arrive in phase 4; for now the ladder step shows the
 * level titles and the student's skill points.
 */
import { useEffect, useState } from "react";
import { z } from "zod";
import { wearGear } from "./gear";
import { Avatar } from "@/features/avatar/Avatar";
import { saveDreamJob } from "@/features/student/profile";
import { fetchCareers } from "@/features/student/queries";
import type { Career } from "@/features/student/schemas";
import { useStudent } from "@/features/student/StudentProvider";
import { LoadingStage } from "@/components/LoadingStage";
import { ReadAloud } from "@/components/ReadAloud";
import { Button, LinkButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { getBrowserClient } from "@/lib/supabase/browser";
import { cn } from "@/lib/cn";

const Guide = z.object({
  day: z.string().catch(""),
  fit: z.array(z.string()).catch([]),
  skills: z.array(z.string()).catch([]),
  subj: z.array(z.string()).catch([]),
  cape: z.array(z.string()).catch([]),
  uni: z.string().catch(""),
  after: z.string().catch(""),
  job: z.string().catch(""),
});

const Ladder = z.array(z.object({ level: z.number(), title: z.string() }));
const Progress = z.object({ skill_points: z.number(), level: z.number() }).nullable();

type Extra = { ladder: z.infer<typeof Ladder>; progress: z.infer<typeof Progress> };

async function fetchLadder(careerId: string, studentId: string): Promise<Extra> {
  const sb = getBrowserClient();
  if (!sb) return { ladder: [], progress: null };
  const [levels, prog] = await Promise.all([
    sb.from("career_levels").select("level, title").eq("career_id", careerId).order("level"),
    sb.from("career_progress").select("skill_points, level").eq("career_id", careerId).eq("student_id", studentId).maybeSingle(),
  ]);
  return { ladder: Ladder.parse(levels.data ?? []), progress: Progress.parse(prog.data ?? null) };
}

export function CareerGuide({ careerId, universityNote }: { careerId: string; universityNote: string }) {
  const { student, refresh } = useStudent();
  const [career, setCareer] = useState<Career | null | "missing">(null);
  const [extra, setExtra] = useState<Extra>({ ladder: [], progress: null });
  const [fit, setFit] = useState<Record<number, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    fetchCareers().then((all) => setCareer(all.find((c) => c.id === careerId) ?? "missing"), () => setCareer("missing"));
    fetchLadder(careerId, student.id).then(setExtra, () => undefined);
  }, [careerId, student.id]);

  if (career === null) return <LoadingStage />;
  if (career === "missing") {
    return (
      <div className="py-10 text-center">
        <p className="font-display text-2xl">We could not find that career.</p>
        <LinkButton href="/careers" tone="panel" className="mt-4">All careers</LinkButton>
      </div>
    );
  }

  const g = Guide.parse(career.data.guide ?? {});
  const isDream = student.dreamJob === career.id;
  const yes = Object.values(fit).filter(Boolean).length;
  const answered = Object.keys(fit).length;

  async function toggleDream() {
    if (career === null || career === "missing") return;
    setSaving(true);
    const err = await saveDreamJob(student, isDream ? null : career.id);
    setSaving(false);
    setNote(err);
    if (!err) await refresh();
  }

  const steps: { title: string; body: React.ReactNode }[] = [
    { title: "Skills you use now", body: <Chips items={g.skills} /> },
    {
      title: "The career ladder",
      body: (
        <>
          <ol className="flex flex-wrap gap-2">
            {extra.ladder.map((l) => (
              <li key={l.level} className="rounded-btn border border-line bg-panel-2 px-3 py-1 font-extrabold">
                Level {l.level}: {l.title}
              </li>
            ))}
          </ol>
          <p className="mt-2 text-sm text-mute">
            You have {extra.progress?.skill_points ?? 0} skill points here. You earn them by getting {career.name.toLowerCase()} questions right. Ladder missions open soon.
          </p>
        </>
      ),
    },
    { title: "CSEC subjects", body: <Chips items={g.subj} /> },
    { title: "CAPE subjects", body: <Chips items={g.cape} /> },
    { title: "Getting into university", body: <><p>{g.uni}</p><p className="mt-2 text-sm text-mute">{universityNote}</p></> },
    { title: "Training", body: <p>{g.after}</p> },
    { title: "Your first job", body: <p>{g.job}</p> },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      <LinkButton href="/careers" tone="ghost" className="mb-4">
        <Icon name="back" size={20} /> All careers
      </LinkButton>

      <div className="grid items-center gap-4 min-[640px]:grid-cols-[200px_1fr]">
        <div className="flex justify-center rounded-card" style={{ background: `radial-gradient(circle at 50% 110%, ${career.colour}66, transparent 70%)` }}>
          <Avatar config={wearGear(student.avatar, career.data.level1_gear)} pose="celebrate" idle className="h-[280px] w-[140px]" label={`You as a ${career.name}`} />
        </div>
        <div>
          <h1 className="font-display text-5xl" style={{ color: career.colour }}>{career.name}</h1>
          {career.data.summary && <p className="mt-1 text-lg">{career.data.summary}</p>}
          {career.data.outfit_line && <p className="mt-1 text-sm text-mute">Outfit: {career.data.outfit_line}</p>}
          <Button tone={isDream ? "panel" : "gold"} className="mt-4" onClick={() => void toggleDream()} disabled={saving}>
            {isDream ? "This is my dream job" : "Make this my dream job"}
          </Button>
          {note && <p className="mt-2 text-bad" role="alert">{note}</p>}
        </div>
      </div>

      <Card className="mt-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-2xl">A day in the job</h2>
          <ReadAloud text={g.day} />
        </div>
        <p className="mt-2 text-lg">{g.day}</p>
      </Card>

      <Card className="mt-4">
        <h2 className="font-display text-2xl">Is it a fit?</h2>
        <ul className="mt-3 grid gap-3">
          {g.fit.map((q, i) => (
            <li key={q} className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold">{q}</span>
              <span className="flex gap-2">
                {[true, false].map((v) => (
                  <button
                    key={String(v)}
                    aria-pressed={fit[i] === v}
                    onClick={() => setFit((f) => ({ ...f, [i]: v }))}
                    className={cn("min-h-11 min-w-16 rounded-btn border-2 px-3 font-display", fit[i] === v ? (v ? "border-cyan bg-cyan/15 text-cyan" : "border-coral bg-coral/15 text-coral") : "border-line text-mute")}
                  >
                    {v ? "Yes" : "No"}
                  </button>
                ))}
              </span>
            </li>
          ))}
        </ul>
        {answered === g.fit.length && g.fit.length > 0 && (
          <p className="mt-4 font-extrabold text-gold" role="status">
            {yes >= 2 ? `You said yes to ${yes} of ${g.fit.length}. This one could suit you.` : `You said yes to ${yes} of ${g.fit.length}. Have a look at a few more careers too.`}
          </p>
        )}
      </Card>

      <h2 className="mt-8 font-display text-3xl">Your path, step by step</h2>
      <ol className="mt-3 grid gap-3">
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-display text-xl text-[#1a1205]" style={{ background: career.colour }}>
              {i + 1}
            </span>
            <Card className="flex-1 p-4">
              <h3 className="font-display text-xl">{s.title}</h3>
              <div className="mt-1">{s.body}</div>
            </Card>
          </li>
        ))}
      </ol>

      <p className="mt-6 rounded-card border border-gold/40 bg-gold/10 p-4 font-bold">
        Entry rules change. Check with your guidance counsellor before you pick your CSEC and CAPE subjects.
      </p>
    </div>
  );
}

function Chips({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((t) => (
        <li key={t} className="rounded-full border border-line bg-panel-2 px-3 py-0.5 font-bold">{t}</li>
      ))}
    </ul>
  );
}
