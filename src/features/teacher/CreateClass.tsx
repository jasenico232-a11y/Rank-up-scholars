"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createClass } from "./actions";
import { field } from "./Onboarding";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export function CreateClass({ first }: { first: boolean }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <Card>
      <h2 className="text-2xl">{first ? "Make your first class" : "New class"}</h2>
      <form
        className="mt-4 grid gap-4 min-[640px]:grid-cols-[1fr_140px_auto] min-[640px]:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await createClass({ name, grade: grade ? Number(grade) : null });
            if (!r.ok) return setError(r.error);
            router.push(`/teacher/classes/${r.data.id}`);
          });
        }}
      >
        <label className="font-extrabold">
          Class name
          <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="4C English" maxLength={60} required />
        </label>
        <label className="font-extrabold">
          Grade
          <select className={field} value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option value="">Any</option>
            {[7, 8, 9, 10, 11, 12, 13].map((g) => <option key={g} value={g}>Grade {g}</option>)}
          </select>
        </label>
        <Button type="submit" disabled={pending} className="min-h-12">Make class</Button>
      </form>
      {error && <p className="mt-3 font-bold text-bad" role="alert">{error}</p>}
    </Card>
  );
}
