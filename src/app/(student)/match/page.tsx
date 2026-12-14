import type { Metadata } from "next";
import { z } from "zod";
import { LoadingStage } from "@/components/LoadingStage";
import { NotConnected } from "@/components/NotConnected";
import { MatchRunner } from "@/features/match/MatchRunner";
import { StudentProvider } from "@/features/student/StudentProvider";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Match" };

const Query = z.object({
  mode: z.enum(["reading", "maths", "career", "weak"]).catch("reading"),
  type: z.enum(["ranked", "practice"]).catch("ranked"),
});

/** Full screen, no tab bar: a match needs every pixel on a small phone. */
export default async function MatchPage({ searchParams }: PageProps<"/match">) {
  if (!isSupabaseConfigured()) return <NotConnected />;
  const raw = await searchParams;
  const q = Query.parse({ mode: first(raw.mode), type: first(raw.type) });
  return (
    <StudentProvider fallback={<LoadingStage />}>
      <MatchRunner key={`${q.mode}-${q.type}`} mode={q.mode} practice={q.type === "practice"} />
    </StudentProvider>
  );
}

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}
