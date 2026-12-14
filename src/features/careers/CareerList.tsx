"use client";

/** Every career as a card, with the student's own player in its gear. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { wearGear } from "./gear";
import { Avatar } from "@/features/avatar/Avatar";
import { fetchCareers } from "@/features/student/queries";
import type { Career } from "@/features/student/schemas";
import { useStudent } from "@/features/student/StudentProvider";
import { LoadingStage } from "@/components/LoadingStage";
import { Pill } from "@/components/ui/Pill";

export function CareerList() {
  const { student } = useStudent();
  const [careers, setCareers] = useState<Career[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchCareers().then(setCareers, () => setFailed(true));
  }, []);

  if (failed) return <p className="py-10 text-center text-mute">We could not load the careers. Check your data and try again.</p>;
  if (!careers) return <LoadingStage />;

  const sorted = careers.slice().sort((a, b) => Number(b.id === student.dreamJob) - Number(a.id === student.dreamJob));

  return (
    <div>
      <h1 className="font-display text-4xl">Careers</h1>
      <p className="mt-1 max-w-xl text-mute">Pick a job you like. See what a day looks like and which subjects get you there.</p>
      <ul className="mt-5 grid grid-cols-2 gap-3 min-[640px]:grid-cols-3 min-[900px]:grid-cols-4">
        {sorted.map((c) => (
          <li key={c.id}>
            <Link
              href={`/careers/${c.id}`}
              className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-panel transition-transform hover:-translate-y-0.5"
              style={{ borderTopColor: c.colour, borderTopWidth: 6 }}
            >
              <div className="relative flex h-40 justify-center overflow-hidden" style={{ background: `radial-gradient(circle at 50% 120%, ${c.colour}55, transparent 70%)` }}>
                <Avatar config={wearGear(student.avatar, c.data.level1_gear)} crop="full" className="mt-3 h-[260px] w-[130px]" />
              </div>
              <div className="flex flex-1 flex-col gap-1 p-3">
                <p className="font-display text-xl leading-tight">{c.name}</p>
                {c.data.summary && <p className="text-sm text-mute">{c.data.summary}</p>}
                {c.id === student.dreamJob && <Pill tone="gold" className="mt-auto self-start">Dream job</Pill>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
