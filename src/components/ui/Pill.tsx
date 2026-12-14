import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const TONES = {
  gold: "bg-gold/15 text-gold border-gold/40",
  coral: "bg-coral/15 text-[#ff8a7a] border-coral/40",
  cyan: "bg-cyan/15 text-cyan border-cyan/40",
  violet: "bg-violet/15 text-violet border-violet/40",
  mute: "bg-panel-2 text-mute border-line",
} as const;

export function Pill({ tone = "mute", children, className }: { tone?: keyof typeof TONES; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-sm font-extrabold", TONES[tone], className)}>
      {children}
    </span>
  );
}
