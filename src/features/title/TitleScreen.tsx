"use client";

/**
 * Title and loader: night sky with slow rays, the rank shield, the player's
 * head running along a race track to a flag, and rotating career tips.
 * While the bar runs it checks whether this device is already linked to a
 * player, so the button goes straight to the right place.
 */
import Link from "next/link";
import { useEffect, useState } from "react";
import { Avatar } from "@/features/avatar/Avatar";
import { LinkButton } from "@/components/ui/Button";
import { RankShield } from "@/components/ui/RankShield";
import { getBrowserClient } from "@/lib/supabase/browser";

type Tip = { name: string; summary: string; colour: string };
type Destination = "join" | "play" | "teacher" | null;

const RUNNER = { skin: "#7b4b2f", hair: "fade", top: "coral", head: "phones" };

async function whereTo(): Promise<Destination> {
  const sb = getBrowserClient();
  if (!sb) return "join";
  const { data } = await sb.auth.getSession();
  const user = data.session?.user;
  if (!user) return "join";
  if (!user.is_anonymous) return "teacher";
  const link = await sb.from("student_sessions").select("student_id").eq("auth_user_id", user.id).maybeSingle();
  return link.data ? "play" : "join";
}

export function TitleScreen({ tips, connected }: { tips: Tip[]; connected: boolean }) {
  const [progress, setProgress] = useState(0);
  const [dest, setDest] = useState<Destination>(null);
  const [tip, setTip] = useState(0);

  useEffect(() => {
    let alive = true;
    const started = performance.now();
    const check = connected ? whereTo().catch(() => "join" as const) : Promise.resolve("join" as const);
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (performance.now() - started) / 1100);
      if (alive) setProgress(Math.round(t * 92));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    void check.then((d) => {
      const wait = Math.max(0, 1100 - (performance.now() - started));
      setTimeout(() => {
        if (!alive) return;
        setProgress(100);
        setDest(d);
      }, wait);
    });
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [connected]);

  useEffect(() => {
    const id = setInterval(() => setTip((n) => (n + 1) % tips.length), 3200);
    return () => clearInterval(id);
  }, [tips.length]);

  const current = tips[tip];
  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden px-5 py-10">
      <div className="rays pointer-events-none absolute -top-1/3 left-1/2 h-[160vmax] w-[160vmax] -translate-x-1/2" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#06121a] to-transparent" aria-hidden="true" />

      <div className="relative flex w-full max-w-md flex-col items-center text-center">
        <RankShield rp={0} size={84} className="drop-shadow-[0_6px_18px_rgba(255,201,60,.35)]" />
        <h1 className="mt-4 text-[44px] leading-none sm:text-6xl">
          Rank<span className="text-coral">Up</span>
          <span className="mt-1 block text-2xl text-gold sm:text-3xl">Academy</span>
        </h1>
        <p className="mt-3 max-w-xs text-mute">Play your lessons. Climb the league. Dress for the job you want.</p>

        <div className="mt-10 w-full">
          <div className="relative h-16">
            <div className="absolute inset-x-0 bottom-3 h-3 rounded-full bg-panel ring-1 ring-line">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan to-gold transition-[width] duration-150" style={{ width: `${progress}%` }} />
              <div className="absolute inset-0 rounded-full bg-[repeating-linear-gradient(90deg,transparent_0_18px,rgba(255,255,255,.18)_18px_20px)]" />
            </div>
            <div className="absolute bottom-4 -translate-x-1/2 transition-[left] duration-150" style={{ left: `${Math.max(6, Math.min(94, progress))}%` }}>
              <Avatar config={RUNNER} crop="head" className="h-12 w-12 drop-shadow-[0_3px_0_rgba(0,0,0,.4)]" />
            </div>
            <svg viewBox="0 0 24 32" className="absolute right-0 bottom-5 h-9 w-7" aria-hidden="true">
              <path d="M3 2v28" stroke="#f1f8f7" strokeWidth="2.5" strokeLinecap="round" />
              <path d="M4 3h16l-4 5 4 5H4Z" fill="#ff5d4a" />
            </svg>
          </div>
          <p className="sr-only" aria-live="polite">{progress < 100 ? "Loading" : "Ready"}</p>
        </div>

        <div className="mt-6 min-h-24 w-full">
          {dest ? (
            <div className="rise-in flex flex-col items-center gap-3">
              {dest === "play" && <LinkButton href="/play" size="lg" block>Play</LinkButton>}
              {dest === "join" && <LinkButton href="/join" size="lg" block>Join your class</LinkButton>}
              {dest === "teacher" && <LinkButton href="/teacher" tone="cyan" size="lg" block>Open your classes</LinkButton>}
              {dest !== "teacher" && (
                <Link href="/teacher/sign-in" className="min-h-11 px-3 py-2 font-extrabold text-mute underline-offset-4 hover:text-ink hover:underline">
                  I am a teacher
                </Link>
              )}
              {!connected && <p className="text-sm text-mute">Classes open here soon.</p>}
            </div>
          ) : (
            <div key={tip} className="rise-in rounded-card border border-line bg-panel/70 px-4 py-3 text-left">
              <p className="font-display text-lg" style={{ color: current?.colour }}>{current?.name}</p>
              <p className="text-mute">{current?.summary}</p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
