"use client";

/** First visit: the name students call you and your school. */
import { useState, useTransition } from "react";
import { setUpTeacher } from "./actions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export const field = "mt-1 w-full min-h-12 rounded-btn border-2 border-line bg-bg px-4 text-lg text-ink placeholder:text-mute/70 focus:border-cyan";

export function Onboarding({ schools }: { schools: { id: string; name: string; parish: string | null }[] }) {
  const [name, setName] = useState("");
  const [schoolId, setSchoolId] = useState(schools.length === 1 ? schools[0].id : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <Card>
        <h1 className="text-3xl">Welcome, teacher</h1>
        <p className="mt-1 text-mute">Two quick things, then you can make your first class.</p>
        <form
          className="mt-5 grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const r = await setUpTeacher({ displayName: name, schoolId });
              if (!r.ok) setError(r.error);
            });
          }}
        >
          <label className="font-extrabold">
            The name students call you
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Miss Brown" maxLength={80} required />
          </label>
          <label className="font-extrabold">
            Your school
            <select className={field} value={schoolId} onChange={(e) => setSchoolId(e.target.value)} required>
              <option value="" disabled>Pick your school</option>
              {schools.map((s) => (
                <option key={s.id} value={s.id}>{s.parish ? `${s.name}, ${s.parish}` : s.name}</option>
              ))}
            </select>
          </label>
          {schools.length === 0 && <p className="text-mute">No schools are set up yet. Ask the project owner to add yours.</p>}
          {error && <p className="font-bold text-bad" role="alert">{error}</p>}
          <Button type="submit" size="lg" block disabled={pending || !schools.length}>Continue</Button>
        </form>
      </Card>
    </main>
  );
}
