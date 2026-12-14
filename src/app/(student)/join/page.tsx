import type { Metadata } from "next";
import { NotConnected } from "@/components/NotConnected";
import { JoinFlow } from "@/features/join/JoinFlow";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: "Join your class" };

export default function JoinPage() {
  if (!isSupabaseConfigured()) return <NotConnected />;
  return <JoinFlow />;
}
