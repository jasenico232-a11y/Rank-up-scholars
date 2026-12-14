import careers from "../../content/careers.json";
import { TitleScreen } from "@/features/title/TitleScreen";
import { isSupabaseConfigured } from "@/lib/supabase/env";

type CareerTip = { name: string; summary: string; colour: string };

export default function Home() {
  const tips: CareerTip[] = (careers.careers as CareerTip[]).map((c) => ({ name: c.name, summary: c.summary, colour: c.colour }));
  return <TitleScreen tips={tips} connected={isSupabaseConfigured()} />;
}
