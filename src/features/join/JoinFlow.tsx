"use client";

/**
 * Student join: class code, tap your nickname, tap your three pictures.
 * Underneath, the device signs in anonymously (with Turnstile when set up)
 * and link_student() checks the PIN on the server.
 */
import { useRouter } from "next/navigation";
import { useCallback, useState, type FormEvent } from "react";
import { z } from "zod";
import { Avatar } from "@/features/avatar/Avatar";
import { PinPad } from "@/features/join/PinPad";
import { Turnstile, turnstileRequired } from "@/features/join/Turnstile";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ReadAloud } from "@/components/ReadAloud";
import { Icon } from "@/components/ui/Icon";
import { getBrowserClient } from "@/lib/supabase/browser";

const Roster = z.array(z.object({ nickname: z.string(), avatar: z.unknown() }));
type Step = { kind: "code" } | { kind: "name"; code: string; roster: z.infer<typeof Roster> } | { kind: "pin"; code: string; nickname: string; avatar: unknown; roster: z.infer<typeof Roster> };

const CODE_RE = /^[A-Z0-9]{6}$/;

export function JoinFlow() {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "code" });
  const [code, setCode] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const onToken = useCallback((t: string | null) => setToken(t), []);

  async function ensureSession() {
    const sb = getBrowserClient();
    if (!sb) throw new Error("not connected");
    const { data } = await sb.auth.getSession();
    if (data.session?.user && !data.session.user.is_anonymous) {
      await sb.auth.signOut();
    } else if (data.session) {
      return sb;
    }
    const { error } = await sb.auth.signInAnonymously({ options: { captchaToken: token ?? undefined } });
    if (error) throw error;
    return sb;
  }

  async function submitCode(e: FormEvent) {
    e.preventDefault();
    const clean = code.trim().toUpperCase();
    if (!CODE_RE.test(clean)) {
      setMessage("A class code has 6 letters and numbers.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const sb = await ensureSession();
      const { data, error } = await sb.rpc("class_roster", { p_join_code: clean });
      if (error) throw error;
      const roster = Roster.parse(data ?? []);
      if (roster.length === 0) setMessage("We could not find that class. Check the code on your card.");
      else setStep({ kind: "name", code: clean, roster });
    } catch {
      setMessage(turnstileRequired() && !token ? "Tick the box first, then try again." : "Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function submitPin(pin: number[]): Promise<"ok" | "wrong" | "locked" | "error"> {
    if (step.kind !== "pin") return "error";
    const sb = getBrowserClient();
    if (!sb) return "error";
    const { data, error } = await sb.rpc("link_student", { p_join_code: step.code, p_nickname: step.nickname, p_pin: pin.join("-") });
    if (error) return /too many tries|ask your teacher/i.test(error.message) ? "locked" : "error";
    if (!data) return "wrong";
    const fresh = !step.avatar || (typeof step.avatar === "object" && Object.keys(step.avatar as object).length === 0);
    router.replace(fresh ? "/create" : "/play");
    return "ok";
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-4 py-6">
      <div className="flex items-center gap-3">
        {step.kind !== "code" ? (
          <button
            type="button"
            onClick={() => setStep(step.kind === "pin" ? { kind: "name", code: step.code, roster: step.roster } : { kind: "code" })}
            className="grid h-11 w-11 place-items-center rounded-full border-2 border-line text-ink hover:border-mute"
            aria-label="Back"
          >
            <Icon name="back" />
          </button>
        ) : null}
        <p className="font-display text-2xl">
          Rank<span className="text-coral">Up</span>
        </p>
      </div>

      {step.kind === "code" && (
        <Card className="rise-in mt-8">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-3xl">Type your class code</h1>
            <ReadAloud text="Type your class code. It is on your login card." />
          </div>
          <p className="mt-1 text-mute">It is on your login card.</p>
          <form onSubmit={submitCode} className="mt-5 flex flex-col gap-4">
            <label className="sr-only" htmlFor="code">Class code</label>
            <input
              id="code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              inputMode="text"
              placeholder="ABC123"
              className="h-16 w-full rounded-btn border-2 border-line bg-panel-2 text-center font-display text-4xl tracking-[0.3em] uppercase placeholder:text-mute/40 focus:border-cyan focus:outline-none"
            />
            <Turnstile onToken={onToken} />
            {message && <p role="alert" className="font-bold text-bad">{message}</p>}
            <Button type="submit" size="lg" block disabled={busy || code.length !== 6}>
              {busy ? "Checking" : "Next"}
            </Button>
          </form>
        </Card>
      )}

      {step.kind === "name" && (
        <div className="rise-in mt-8">
          <div className="flex items-start justify-between gap-3">
            <h1 className="text-3xl">Tap your name</h1>
            <ReadAloud text="Tap your name." />
          </div>
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {step.roster.map((s) => (
              <li key={s.nickname}>
                <button
                  type="button"
                  onClick={() => setStep({ kind: "pin", code: step.code, nickname: s.nickname, avatar: s.avatar, roster: step.roster })}
                  className="flex min-h-24 w-full flex-col items-center gap-1 rounded-card border-2 border-line bg-panel p-3 font-extrabold hover:border-cyan"
                >
                  <Avatar config={s.avatar} crop="head" className="h-14 w-14" />
                  <span className="break-all">{s.nickname}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {step.kind === "pin" && (
        <div className="rise-in mt-6 flex flex-col items-center">
          <Avatar config={step.avatar} crop="head" className="h-20 w-20" />
          <h1 className="mt-2 text-3xl">Hi, {step.nickname}</h1>
          <div className="mt-1 flex items-center gap-2 text-mute">
            <span>Tap your three pictures in order.</span>
            <ReadAloud text="Tap your three pictures in order." className="h-9 w-9" />
          </div>
          <PinPad onSubmit={submitPin} />
        </div>
      )}
    </main>
  );
}
