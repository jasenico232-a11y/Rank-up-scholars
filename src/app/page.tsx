import careers from "../../content/careers.json";
import { TitleScreen, type Destination } from "@/features/title/TitleScreen";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getServerClient } from "@/lib/supabase/server";

type CareerTip = { name: string; summary: string; colour: string };

/**
 * Works out on the server where the Play button should go, so the title
 * screen does not need to ship the Supabase client to the phone.
 */
async function whereTo(): Promise<Destination> {
  const sb = await getServerClient();
  if (!sb) return "join";
  const { data } = await sb.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return "join";
  if (!claims.is_anonymous) return "teacher";
  const link = await sb.from("student_sessions").select("student_id").eq("auth_user_id", claims.sub).maybeSingle();
  return link.data ? "play" : "join";
}

export default async function Home() {
  const tips: CareerTip[] = (careers.careers as CareerTip[]).map((c) => ({ name: c.name, summary: c.summary, colour: c.colour }));
  const connected = isSupabaseConfigured();
  const dest = connected ? await whereTo().catch(() => "join" as const) : "join";
  return <TitleScreen tips={tips} connected={connected} dest={dest} />;
}
