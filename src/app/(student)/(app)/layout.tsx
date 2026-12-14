import { StudentNav } from "@/components/StudentNav";
import { NotConnected } from "@/components/NotConnected";
import { StudentProvider } from "@/features/student/StudentProvider";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoadingStage } from "@/components/LoadingStage";

export default function StudentAppLayout({ children }: LayoutProps<"/">) {
  if (!isSupabaseConfigured()) return <NotConnected />;
  return (
    <StudentProvider fallback={<LoadingStage />}>
      <StudentNav />
      <main className="mx-auto w-full max-w-5xl px-4 pt-5 pb-28 min-[820px]:pb-12">{children}</main>
    </StudentProvider>
  );
}
