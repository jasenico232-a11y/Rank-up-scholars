import Link from "next/link";
import { NotConnected } from "@/components/NotConnected";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function TeacherAuthLayout({ children }: LayoutProps<"/teacher">) {
  if (!isSupabaseConfigured()) return <NotConnected />;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-4 py-10">
      <Link href="/" className="text-center font-display text-4xl">
        Rank<span className="text-coral">Up</span> <span className="text-mute">Academy</span>
      </Link>
      {children}
    </main>
  );
}
