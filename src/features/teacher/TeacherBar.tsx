import Link from "next/link";
import { signOut } from "./actions";

/** Top bar for teacher pages. Teachers work on laptops and phones alike. */
export function TeacherBar({ name, school }: { name: string; school: string | null }) {
  return (
    <header className="no-print border-b border-line bg-[#0c222b]">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
        <Link href="/teacher" className="font-display text-2xl">
          Rank<span className="text-coral">Up</span> <span className="text-base text-mute">Teacher</span>
        </Link>
        <p className="ml-auto text-sm text-mute">
          {name}
          {school ? `, ${school}` : ""}
        </p>
        <form action={signOut}>
          <button className="min-h-11 rounded-btn px-3 font-extrabold text-cyan hover:bg-panel-2">Sign out</button>
        </form>
      </div>
    </header>
  );
}
