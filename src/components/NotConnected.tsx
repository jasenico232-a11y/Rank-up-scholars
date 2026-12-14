import Link from "next/link";
import { Card } from "@/components/ui/Card";

/** Shown while the site runs without a Supabase project. */
export function NotConnected() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md place-items-center p-6">
      <Card className="text-center">
        <h1 className="text-3xl">Almost ready</h1>
        <p className="mt-3 text-mute">
          The game is not connected to its database yet. Once it is, classes can sign in and play here.
        </p>
        <Link href="/styleguide" className="mt-5 inline-block font-extrabold text-cyan underline">
          See the players and the look
        </Link>
      </Card>
    </main>
  );
}
