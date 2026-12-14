import type { Metadata } from "next";
import { LoadingStage } from "@/components/LoadingStage";
import { NotConnected } from "@/components/NotConnected";
import { CreatePlayer } from "@/features/student/CreatePlayer";
import { StudentProvider } from "@/features/student/StudentProvider";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Create your player" };

export default function CreatePage() {
  if (!isSupabaseConfigured()) return <NotConnected />;
  return (
    <StudentProvider fallback={<LoadingStage />}>
      <main className="mx-auto w-full max-w-5xl px-4 py-6">
        <CreatePlayer />
      </main>
    </StudentProvider>
  );
}
