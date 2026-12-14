"use client";

/**
 * Teacher sign-in and sign-up: email and password, or a one-time link by
 * email. Supabase sets the session cookie; the proxy and the teacher layout
 * check it on the server.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Turnstile, turnstileRequired } from "@/features/join/Turnstile";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { getBrowserClient } from "@/lib/supabase/browser";

type Mode = "sign-in" | "sign-up";

const Email = z.string().trim().email("Check your email address.");
const Password = z.string().min(8, "Use at least 8 characters for your password.").max(72);

const input = "mt-1 w-full min-h-12 rounded-btn border-2 border-line bg-bg px-4 text-lg text-ink placeholder:text-mute/70 focus:border-cyan";

export function AuthForm({ mode, linkError }: { mode: Mode; linkError?: boolean }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [captchaKey, setCaptchaKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(linkError ? "That link has expired or was used already. Ask for a new one." : null);
  const [sent, setSent] = useState<string | null>(null);

  const confirmUrl = () => `${window.location.origin}/auth/confirm?next=/teacher`;

  async function run(task: () => Promise<string | null>) {
    if (turnstileRequired() && !token) return setError("Tick the box first.");
    setBusy(true);
    setError(null);
    try {
      const err = await task();
      if (err) {
        setError(err);
        setToken(null);
        setCaptchaKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const em = Email.safeParse(email);
    const pw = Password.safeParse(password);
    if (!em.success) return setError(em.error.issues[0].message);
    if (!pw.success) return setError(pw.error.issues[0].message);
    void run(async () => {
      const sb = getBrowserClient();
      if (!sb) return "The site is not connected yet.";
      const captchaToken = token ?? undefined;
      if (mode === "sign-in") {
        const { error } = await sb.auth.signInWithPassword({ email: em.data, password: pw.data, options: { captchaToken } });
        if (error) return /confirm/i.test(error.message) ? "Open the link in your email first." : "That email and password do not match.";
        router.replace("/teacher");
        router.refresh();
        return null;
      }
      const { data, error } = await sb.auth.signUp({ email: em.data, password: pw.data, options: { captchaToken, emailRedirectTo: confirmUrl() } });
      if (error) return /registered|exists/i.test(error.message) ? "There is already an account for that email. Sign in instead." : "Could not make your account. Try again.";
      if (data.session) {
        router.replace("/teacher");
        router.refresh();
      } else setSent(em.data);
      return null;
    });
  }

  function emailLink() {
    const em = Email.safeParse(email);
    if (!em.success) return setError(em.error.issues[0].message);
    void run(async () => {
      const sb = getBrowserClient();
      if (!sb) return "The site is not connected yet.";
      const { error } = await sb.auth.signInWithOtp({
        email: em.data,
        options: { shouldCreateUser: false, emailRedirectTo: confirmUrl(), captchaToken: token ?? undefined },
      });
      // Same answer whether or not the account exists, so the form cannot be used to test emails.
      if (error && !/not found|signups/i.test(error.message)) return "Could not send the link. Try again in a minute.";
      setSent(em.data);
      return null;
    });
  }

  if (sent) {
    return (
      <Card className="text-center">
        <h1 className="text-3xl">Check your email</h1>
        <p className="mt-3 text-mute">
          If there is an account for <span className="font-extrabold text-ink">{sent}</span>, a link is on its way. Open it on this device to {mode === "sign-up" ? "finish making your account" : "sign in"}.
        </p>
        <button className="mt-5 font-extrabold text-cyan underline" onClick={() => setSent(null)}>Use a different email</button>
      </Card>
    );
  }

  return (
    <Card>
      <h1 className="text-3xl">{mode === "sign-in" ? "Teacher sign in" : "Make a teacher account"}</h1>
      <p className="mt-1 text-mute">{mode === "sign-in" ? "Open your classes, rosters and login cards." : "Set up your classes and print login cards for your students."}</p>
      <form className="mt-5 grid gap-4" onSubmit={onSubmit} noValidate>
        <label className="font-extrabold">
          Email
          <input className={input} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="font-extrabold">
          Password
          <input
            className={input}
            type="password"
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </label>
        <Turnstile key={captchaKey} onToken={setToken} />
        {error && <p className="font-bold text-bad" role="alert">{error}</p>}
        <Button type="submit" size="lg" block disabled={busy}>
          {mode === "sign-in" ? "Sign in" : "Make my account"}
        </Button>
        {mode === "sign-in" && (
          <Button tone="ghost" block disabled={busy} onClick={emailLink}>Email me a sign-in link</Button>
        )}
      </form>
      <p className="mt-5 text-center text-mute">
        {mode === "sign-in" ? (
          <>New here? <Link className="font-extrabold text-cyan underline" href="/teacher/sign-up">Make an account</Link></>
        ) : (
          <>Have an account? <Link className="font-extrabold text-cyan underline" href="/teacher/sign-in">Sign in</Link></>
        )}
      </p>
    </Card>
  );
}
